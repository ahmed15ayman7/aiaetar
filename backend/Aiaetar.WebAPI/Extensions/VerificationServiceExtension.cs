using Aiaetar.Services.Services.VerificationService;
using Aiaetar.Services.Settings;

namespace Aiaetar.WebAPI.Extensions;

public static class VerificationServiceExtension
{
    // Public certificate verification: the service, its settings, and the Turnstile client for the human check.
    public static IServiceCollection AddVerification(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<VerificationSettings>().Bind(configuration.GetSection(VerificationSettings.SectionName))
            .ValidateDataAnnotations().ValidateOnStart();
        services.AddHttpClient<ITurnstileVerifier, TurnstileVerifier>(client => client.Timeout = TimeSpan.FromSeconds(10));
        services.AddScoped<IVerificationService, VerificationService>();
        return services;
    }
}
