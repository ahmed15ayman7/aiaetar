using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Services.Settings;

public class VerificationSettings
{
    public const string SectionName = "Verification";

    // Cloudflare Turnstile secret (Verification__TurnstileSecretKey). Empty turns the human check off, e.g. in
    // development; production should set it.
    public string? TurnstileSecretKey { get; set; }

    // Scope: more than 5 failed checks from one IP in 10 minutes asks for the human check.
    [Range(1, 100)]
    public int FailuresBeforeChallenge { get; set; } = 5;

    [Range(1, 1440)]
    public int FailureWindowMinutes { get; set; } = 10;

    // How long a certificate's public data is cached. Suspension, revocation and corrections clear it at once.
    [Range(0, 3600)]
    public int CacheSeconds { get; set; } = 300;
}
