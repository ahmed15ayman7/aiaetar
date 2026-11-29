namespace Aiaetar.Services.Services.AuthService.Dtos;

public class TwoFactorLoginDto
{
    public string ChallengeToken { get; set; } = string.Empty;

    // Exactly one of the two.
    public string? Code { get; set; }
    public string? RecoveryCode { get; set; }
}
