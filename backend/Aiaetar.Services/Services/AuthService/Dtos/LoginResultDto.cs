namespace Aiaetar.Services.Services.AuthService.Dtos;

public enum LoginStatus
{
    // Tokens issued.
    Succeeded,

    // Password was right; send the authenticator code with ChallengeToken to /auth/login/2fa.
    TwoFactorRequired,
}

public class LoginResultDto
{
    public LoginStatus Status { get; set; }
    public string? ChallengeToken { get; set; }
    public DateTime? ChallengeExpiresAt { get; set; }
    public TokenPairDto? Tokens { get; set; }

    // The account holds a permission that needs 2FA but hasn't set it up: the session can only enrol until it does.
    public bool TwoFactorSetupRequired { get; set; }
}
