using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Services.Settings;

public class SessionSettings
{
    public const string SectionName = "Sessions";

    // Absolute session length; refresh-token rotation never extends it.
    [Range(1, 168)]
    public int SessionHours { get; set; } = 8;

    // "Remember me": the full working day agreed in the scope.
    [Range(1, 168)]
    public int RememberMeHours { get; set; } = 24;

    [Range(1, 30)]
    public int TwoFactorChallengeMinutes { get; set; } = 5;

    [Range(1, 20)]
    public int TwoFactorChallengeMaxAttempts { get; set; } = 5;

    // Shown by authenticator apps next to the account.
    [Required]
    public string AuthenticatorIssuer { get; set; } = "AIAETAR";
}
