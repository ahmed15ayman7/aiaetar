using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Services.BackgroundJobs;
using Aiaetar.Services.Services.AssistantService;
using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.ManualService;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.VerificationService;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Tests.Common;

// The real pipeline in a "Testing" environment, on an in-memory SQLite database seeded with the same sample
// accounts as Development. Redis is swapped for in-memory equivalents, so no external service is needed.
// Behaviour that depends on Postgres itself belongs in Testcontainers-based tests (CLAUDE.md "Testing discipline").
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");
    private readonly SqliteConnection _testConnection = new("DataSource=:memory:");

    // A second database for the admin's test environment (ConnectionStrings:AiaetarTestDB in a real deployment).
    public bool WithTestDatabase { get; init; }
    private readonly string _storageRoot = Path.Combine(Path.GetTempPath(), "aiaetar-tests", Guid.NewGuid().ToString("N"));

    public FakePdfRenderer PdfRenderer { get; } = new();
    public FakeTurnstileVerifier Turnstile { get; } = new();

    // TestServer gives requests no client IP; tests pick one with this header (default 10.1.2.3), so per-IP rules
    // (failure counter, rate limits) can be exercised.
    public const string TestIpHeader = "X-Test-Client-Ip";

    // What WebhookDispatchJob does on its next cycle, run on demand so tests don't wait on a timer.
    public async Task<int> DispatchWebhooksAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<Aiaetar.Services.Services.IntegrationService.Webhooks.IWebhookDispatchService>().DispatchDueAsync(50);
    }

    // What CertificatePdfJob does on its next cycle, run on demand so tests don't wait on a timer.
    public async Task<int> RenderPendingPdfsAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<ICertificatePdfService>().RenderPendingAsync(50);
    }

    // Runs confirmed bulk-issue uploads, as BulkIssueProcessingJob would.
    public async Task<int> RunBulkIssuesAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<IBulkIssueService>().RunQueuedAsync();
    }

    // The facility portal's sample rows: only its own tests ask for them, since they change the seeded cohort and counts.
    public async Task SeedPortalAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        await MockDataSeeder.SeedPortalAsync(scope.ServiceProvider.GetRequiredService<AiaetarDbContext>());
    }

    // One pass of ManualReadingJob.
    public async Task<bool> ReadNextManualAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<IManualReadingService>().ReadNextAsync(CancellationToken.None);
    }

    public ApiFactory()
    {
        _connection.Open();
        _testConnection.Open();
    }

    // Extra configuration for one test, e.g. a lower Email:DailyLimit. Read when the host starts.
    public IReadOnlyDictionary<string, string> Settings { get; init; } = new Dictionary<string, string>();

    // Tests type the same authenticator code several times within its 30 seconds, so by default they use Identity's
    // plain provider; a test of the single-use rule turns it back on.
    public bool SingleUseAuthenticatorCodes { get; init; }

    public FakeEmailSender Email { get; } = new();
    public FakeChatModel Chat { get; } = new();
    public FakeManualPdfReader ManualPdf { get; } = new();
    public TestTimeProvider Clock { get; } = new();

    // What the email jobs do on their next cycle, run on demand.
    public async Task<int> DispatchEmailsAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<IEmailOutboxService>().DispatchDueAsync(100);
    }

    public async Task<ScheduledEmails> RunNotificationSchedulerAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<INotificationScheduler>().RunAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        // UseSetting, not ConfigureAppConfiguration: Program.cs reads these before Build(), and only
        // host settings are visible that early under minimal hosting.
        builder.UseSetting("ConnectionStrings:AiaetarDB", "Host=unused;Database=unused;Username=unused;Password=unused");
        // In-memory, as the comment above promises and as the end-to-end stack runs it. Setting only a connection
        // string left every cache call trying to reach a Redis that is not there: a fast refusal was handled, a slow
        // one surfaced as a 5 s backlog timeout and failed whichever test happened to be running.
        builder.UseSetting("Redis:UseInMemory", "true");
        builder.UseSetting("Redis:ConnectionString", "localhost:6379,connectTimeout=100");
        builder.UseSetting("Jwt:Key", "test-signing-key-that-is-at-least-32-bytes-long");
        builder.UseSetting("Cors:AllowedOrigins:0", "http://localhost:3000");
        builder.UseSetting("RateLimiting:AuthPermitLimit", "1000");
        builder.UseSetting("RateLimiting:GeneralPermitLimit", "1000");
        builder.UseSetting("Encryption:Keys:1", TestKeys.EncryptionKey);
        builder.UseSetting("Encryption:HmacKey", TestKeys.HmacKey);
        builder.UseSetting("Storage:Provider", "FileSystem");
        builder.UseSetting("Storage:RootPath", _storageRoot);
        builder.UseSetting("RateLimiting:VerifyPermitLimit", "1000");
        foreach (var (key, value) in Settings)
            builder.UseSetting(key, value);

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<DbContextOptions<AiaetarDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<AiaetarDbContext>>();
            services.AddDbContext<AiaetarDbContext>(options => options.UseSqlite(_connection));
            services.RemoveAllKeyed<DbContextOptions<AiaetarDbContext>>(DataEnvironment.Test);
            if (WithTestDatabase)
                services.AddKeyedSingleton(DataEnvironment.Test, (sp, _) =>
                    Aiaetar.WebAPI.Extensions.DatabaseServiceExtension.TestOptions(sp, b => b.UseSqlite(_testConnection)));

            services.RemoveAll<IDistributedCache>();
            services.AddSingleton<IDistributedCache>(new MemoryDistributedCache(Options.Create(new MemoryDistributedCacheOptions())));
            services.AddDataProtection().UseEphemeralDataProtectionProvider();

            var initializer = services.Single(d => d.ImplementationType == typeof(DatabaseInitializer));
            services.Remove(initializer);
            services.AddHostedService<TestDatabaseInitializer>();

            // No Chromium in tests, and no timer: tests run the PDF job themselves (RenderPendingPdfsAsync).
            services.RemoveAll<IPdfRenderer>();
            services.AddSingleton<IPdfRenderer>(PdfRenderer);
            services.Remove(services.Single(d => d.ImplementationType == typeof(CertificatePdfJob)));

            services.RemoveAll<IChatModel>();
            services.AddSingleton<IChatModel>(Chat);
            services.RemoveAll<IManualPdfReader>();
            services.AddSingleton<IManualPdfReader>(ManualPdf);
            services.RemoveAll<IEmailSender>();
            services.AddSingleton<IEmailSender>(Email);
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(Clock);
            foreach (var job in new[] { typeof(EmailDispatchJob), typeof(NotificationSchedulerJob), typeof(BulkIssueProcessingJob), typeof(ManualReadingJob) })
                services.Remove(services.Single(d => d.ImplementationType == job));

            services.RemoveAll<ITurnstileVerifier>();
            services.AddSingleton<ITurnstileVerifier>(Turnstile);
            services.AddTransient<IStartupFilter, TestClientIpStartupFilter>();

            if (!SingleUseAuthenticatorCodes)
                services.Configure<IdentityOptions>(options => options.Tokens.ProviderMap[TokenOptions.DefaultAuthenticatorProvider] =
                    new TokenProviderDescriptor(typeof(AuthenticatorTokenProvider<User>)));
        });
    }

    // Reads a column straight from the database, bypassing EF's decryption — to prove what is stored at rest.
    public string? ReadRaw(string sql, bool testDatabase = false)
    {
        using var command = (testDatabase ? _testConnection : _connection).CreateCommand();
        command.CommandText = sql;
        return command.ExecuteScalar()?.ToString();
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing)
        {
            _connection.Dispose();
            _testConnection.Dispose();
            if (Directory.Exists(_storageRoot))
                Directory.Delete(_storageRoot, recursive: true);
        }
    }

    private sealed class TestClientIpStartupFilter : IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
        {
            app.Use((context, nextMiddleware) =>
            {
                context.Connection.RemoteIpAddress ??= System.Net.IPAddress.Parse(
                    context.Request.Headers[TestIpHeader].ToString() is { Length: > 0 } ip ? ip : "10.1.2.3");
                return nextMiddleware(context);
            });
            next(app);
        };
    }

    private sealed class TestDatabaseInitializer(IServiceScopeFactory scopeFactory, IConfiguration configuration,
        Microsoft.Extensions.Logging.ILogger<TestDatabaseInitializer> logger) : IHostedService
    {
        public async Task StartAsync(CancellationToken cancellationToken)
        {
            await using var scope = scopeFactory.CreateAsyncScope();
            var context = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
            await context.Database.EnsureCreatedAsync(cancellationToken);
            await IdentitySeeder.SeedAsync(scope.ServiceProvider, configuration, logger);
            await CertificateTemplateSeeder.SeedAsync(context, logger);
            await EmailTemplateSeeder.SeedAsync(context, logger);
            await KnowledgeSeeder.SeedAsync(context, logger);
            await MockDataSeeder.SeedUsersAsync(context);
            await MockDataSeeder.SeedPeopleAsync(context, scope.ServiceProvider.GetRequiredService<Aiaetar.Data.Security.IFieldEncryptor>());
            await MockDataSeeder.SeedFacilitiesAsync(context);
            await MockDataSeeder.SeedAssessmentsAsync(context);
            await MockDataSeeder.SeedProgramsAsync(context);
            await MockDataSeeder.SeedCertificatesAsync(context);
            await MockDataSeeder.SeedFilesAsync(context, scope.ServiceProvider.GetRequiredService<IFileStorage>());
            await MockDataSeeder.SeedVerificationAsync(context, scope.ServiceProvider.GetRequiredService<IFileStorage>());
            await MockDataSeeder.SeedInAppNotificationsAsync(context);
            await MockDataSeeder.SeedEmailsAsync(context);
            await MockDataSeeder.SeedAuditAsync(context);

            await using var testScope = scopeFactory.CreateAsyncScope();
            if (!testScope.ServiceProvider.UseEnvironment(test: true))
                return;
            var testContext = testScope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
            await testContext.Database.EnsureCreatedAsync(cancellationToken);
            await CertificateTemplateSeeder.SeedAsync(testContext, logger);
            await EmailTemplateSeeder.SeedAsync(testContext, logger);
        }

        public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }
}
