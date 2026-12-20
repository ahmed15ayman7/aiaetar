using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.RateLimiting;

using Microsoft.Extensions.Localization;

using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.WebAPI.Helpers;
using Aiaetar.WebAPI.Settings;

namespace Aiaetar.WebAPI.Extensions;

public static class RateLimitingExtension
{
    // Login, 2FA, refresh-token, forgot/reset password — every OTP-driven endpoint.
    public const string AuthPolicy = "auth";

    // The public certificate/badge verification endpoint.
    public const string VerifyPolicy = "verify";

    // The public contact form.
    public const string ContactPolicy = "contact";

    // The site's assistant: every message is a paid call to the language model.
    public const string AssistantPolicy = "assistant";

    // The dashboard's assistant: staff share an office address, so the bucket is per session (the bearer token) rather
    // than per address. The limiter runs before authentication, but a made-up token only buys a 401, never a model call.
    public const string StaffAssistantPolicy = "assistant-staff";

    public static IServiceCollection AddRateLimiting(this IServiceCollection services, IConfiguration configuration)
    {
        var settings = configuration.GetSection(RateLimitingSettings.SectionName).Get<RateLimitingSettings>()
            ?? new RateLimitingSettings();

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            // General policy: every endpoint, per client IP.
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                RateLimitPartition.GetFixedWindowLimiter(ClientKey(context), _ => Window(
                    settings.GeneralPermitLimit, settings.GeneralWindowSeconds)));

            options.AddPolicy(AuthPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(ClientKey(context), _ => Window(
                    settings.AuthPermitLimit, settings.AuthWindowSeconds)));

            options.AddPolicy(VerifyPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(ClientKey(context), _ => Window(
                    settings.VerifyPermitLimit, settings.VerifyWindowSeconds)));

            options.AddPolicy(ContactPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(ClientKey(context), _ => Window(
                    settings.ContactPermitLimit, settings.ContactWindowSeconds)));

            options.AddPolicy(AssistantPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(ClientKey(context), _ => Window(
                    settings.AssistantPermitLimit, settings.AssistantWindowSeconds)));
            options.AddPolicy(StaffAssistantPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(SessionKey(context), _ => Window(
                    settings.AssistantPermitLimit, settings.AssistantWindowSeconds)));

            options.OnRejected = async (context, cancellationToken) =>
            {
                var culture = await RequestCultureResolver.ResolveAsync(context.HttpContext);
                CultureInfo.CurrentCulture = culture;
                CultureInfo.CurrentUICulture = culture;
                var localizer = context.HttpContext.RequestServices.GetRequiredService<IStringLocalizer<SharedResource>>();
                var result = ServiceResult.Fail(
                    localizer[ErrorCodes.RateLimitExceeded], ErrorCodes.RateLimitExceeded, StatusCodes.Status429TooManyRequests);
                context.HttpContext.Response.ContentType = "application/json";
                await context.HttpContext.Response.WriteAsync(
                    JsonSerializer.Serialize(result, new JsonSerializerOptions(JsonSerializerDefaults.Web)), cancellationToken);
            };
        });

        return services;
    }

    // The visitor, not the container: ClientAddress explains why those are different for the site's own calls.
    private static string ClientKey(HttpContext context) =>
        ClientAddress.Resolve(context) ?? "unknown";

    private static string SessionKey(HttpContext context) =>
        context.Request.Headers.Authorization.ToString() is { Length: > 0 } token
            ? "session:" + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)))
            : ClientKey(context);

    private static FixedWindowRateLimiterOptions Window(int permitLimit, int windowSeconds) => new()
    {
        PermitLimit = permitLimit,
        Window = TimeSpan.FromSeconds(windowSeconds),
        QueueLimit = 0,
    };
}
