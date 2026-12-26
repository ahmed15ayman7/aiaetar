using System.Globalization;
using System.Text.Json.Serialization;

using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Localization;
using Microsoft.AspNetCore.Mvc;

using Serilog;

using Aiaetar.Data.Auditing;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Settings;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;
using Aiaetar.WebAPI.Hubs;
using Aiaetar.WebAPI.Middleware;
using Aiaetar.WebAPI.Settings;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((context, services, logger) => logger
    .ReadFrom.Configuration(context.Configuration)
    .ReadFrom.Services(services)
    .Enrich.FromLogContext()
    .WriteTo.Console());

// Controllers: enums as strings; model-binding failures use the same ServiceResult shape as validation (422).
builder.Services
    .AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()))
    .ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = context =>
    {
        var errors = context.ModelState
            .Where(entry => entry.Value is { Errors.Count: > 0 })
            .ToDictionary(entry => entry.Key, entry => entry.Value!.Errors.Select(e => e.ErrorMessage).ToArray());
        var result = ServiceResult.ValidationError(errors);
        return new ObjectResult(result) { StatusCode = result.StatusCode };
    });

// Localization: en default, en/ar from Accept-Language (CLAUDE.md "Localization").
builder.Services.AddLocalization();
var supportedCultures = new[] { new CultureInfo("en"), new CultureInfo("ar") };
builder.Services.Configure<RequestLocalizationOptions>(options =>
{
    options.DefaultRequestCulture = new RequestCulture("en");
    options.SupportedCultures = supportedCultures;
    options.SupportedUICultures = supportedCultures;
    options.RequestCultureProviders = [new AcceptLanguageHeaderRequestCultureProvider()];
});

builder.Services.AddObservability(builder.Configuration);

var corsSettings = builder.Configuration.GetSection(CorsSettings.SectionName).Get<CorsSettings>() ?? new CorsSettings();
builder.Services.AddCors(options => options.AddPolicy(CorsSettings.PolicyName, policy => policy
    .WithOrigins(corsSettings.AllowedOrigins)
    .AllowAnyHeader()
    .AllowAnyMethod()));

// Behind Coolify's reverse proxy the client IP arrives in X-Forwarded-For; rate limiting depends on it.
// Only private networks (the proxy's docker network) are trusted to set it.
var trustedProxies = builder.Configuration.GetSection("ForwardedHeaders:KnownNetworks").Get<string[]>() ?? [];
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
    foreach (var network in trustedProxies)
        options.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(network));

    // One hop is trusted: Coolify's proxy. Anything a client puts in X-Forwarded-For before it is ignored, because
    // the address taken is the one the proxy appended. The site's own server-to-server calls are handled by
    // ClientAddress, which trusts a header only from inside these networks.
    options.ForwardLimit = 1;
});
ClientAddress.Initialize(trustedProxies);

builder.Services.AddFieldEncryption(builder.Configuration);
var connectionString = ConnectionStringResolver.Resolve(builder.Configuration);
// Every SaveChanges is audited with the caller and IP from the current request (see AuditInterceptor).
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<BackgroundAuditActor>();
builder.Services.AddScoped<IAuditContext, HttpAuditContext>();
builder.Services.AddDatabases(builder.Configuration, connectionString);

builder.Services.AddCaching(builder.Configuration, out var redis);
if (redis is null)
{
    // No Redis (end-to-end stack, CI): keys live beside the storage root instead of in the cache.
    builder.Services.AddDataProtection()
        .SetApplicationName("Aiaetar")
        .PersistKeysToFileSystem(new DirectoryInfo(
            builder.Configuration["DataProtection:KeyPath"]
            ?? Path.Combine(builder.Configuration["Storage:RootPath"] ?? "storage", "data-protection-keys")));
}
else
{
    // Permission sets are cached per user in Redis; a deploy can change the role templates, so they are cleared on boot.
    builder.Services.AddHostedService<PermissionCachePurger>();
    builder.Services.AddDataProtection()
        .SetApplicationName("Aiaetar")
        .PersistKeysToStackExchangeRedis(redis, "aiaetar-dataprotection-keys");
}

// Where links in QR codes and emails point; checked at startup (a broken URL would go out in every certificate).
builder.Services.AddOptions<UrlSettings>().Bind(builder.Configuration.GetSection(UrlSettings.SectionName))
    .ValidateDataAnnotations().ValidateOnStart();

builder.Services.AddApplicationServices();
builder.Services.AddSignalR();
builder.Services.AddSingleton<IBulkIssueProgress, BulkIssueHubProgress>();
builder.Services.AddSingleton<IInAppNotificationPusher, NotificationsHubPusher>();
builder.Services.AddFilesAndPdf(builder.Configuration, builder.Environment);
builder.Services.AddVerification(builder.Configuration);
builder.Services.AddNotifications(builder.Configuration);
builder.Services.AddHostedService<DatabaseInitializer>();
builder.Services.AddIdentityService(builder.Configuration);
builder.Services.AddRateLimiting(builder.Configuration);
builder.Services.AddSwaggerDocumentation();

builder.Services.AddHealthChecks()
    .AddCheck<ReadinessHealthCheck>("ready")
    .AddCheck<MigrationDriftHealthCheck>("migrations");

if (builder.Environment.IsDevelopment())
    builder.Services.AddHttpLogging(_ => { });

builder.Services.AddHsts(options =>
{
    options.MaxAge = TimeSpan.FromDays(365);
    options.IncludeSubDomains = true;
});
builder.WebHost.ConfigureKestrel(options => options.AddServerHeader = false);

var app = builder.Build();

app.Logger.LogInformation("Database: {ConnectionString}", ConnectionStringResolver.Mask(connectionString));

app.UseForwardedHeaders();

if (app.Environment.IsDevelopment())
{
    app.UseOpenApi();
    app.UseSwaggerUi();
    app.UseHttpLogging();
}

if (app.Environment.IsProduction())
    app.UseHsts();

app.UseMiddleware<SecurityHeadersMiddleware>();
app.UseHttpsRedirection();

app.UseCors(CorsSettings.PolicyName);

app.UseExceptionHandler("/error");
app.UseMiddleware<ExceptionMiddleware>();

app.UseRateLimiter();

app.UseRequestLocalization();

app.UseAuthentication();
app.UseAuthorization();
app.UseMiddleware<TestEnvironmentMiddleware>();

app.MapControllers();
app.MapHub<BulkIssueHub>(BulkIssueHub.Path);
app.MapHub<NotificationsHub>(NotificationsHub.Path);

// Probes for Coolify/Docker, public on purpose: they answer "Healthy", or what is not, and never any data.
// live: the process is up. ready: the database, Redis and file storage answer, and the database has run every
// migration the code carries, so a deploy that ships ahead of its schema fails here rather than in the feature.
app.MapGet("/health", () => Results.Ok(new { status = "ok" })).AllowAnonymous().DisableRateLimiting();
app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false }).AllowAnonymous().DisableRateLimiting();
app.MapHealthChecks("/health/ready", new HealthCheckOptions { ResponseWriter = HealthResponse.WriteAsync }).AllowAnonymous().DisableRateLimiting();

// A production instance on the Pickup provider writes .eml files to disk instead of sending them: the outbox looks
// healthy and nobody receives the email. That is how a security alert failed, so say it at startup.
if (app.Environment.IsProduction()
    && !string.Equals(app.Configuration[$"{EmailSettings.SectionName}:{nameof(EmailSettings.Provider)}"], "Smtp", StringComparison.OrdinalIgnoreCase))
{
    app.Logger.LogWarning(
        "Email provider is not Smtp in Production: messages are written as .eml files under {PickupDirectory} and are never delivered. Set Email__Provider=Smtp.",
        app.Configuration[$"{EmailSettings.SectionName}:{nameof(EmailSettings.PickupDirectory)}"]);
}

// Says in the deploy's own log whether the database is behind the code, the same comparison the readiness probe makes.
app.ReportWhenStarted();

await app.RunAsync();

public partial class Program;
