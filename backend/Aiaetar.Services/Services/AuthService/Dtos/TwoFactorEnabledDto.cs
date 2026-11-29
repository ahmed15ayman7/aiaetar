namespace Aiaetar.Services.Services.AuthService.Dtos;

public class TwoFactorEnabledDto
{
    // Shown once. Each works one time in place of an authenticator code.
    public required IReadOnlyList<string> RecoveryCodes { get; set; }

    // A fresh multi-factor session replacing the password-only one the request came from.
    public required TokenPairDto Tokens { get; set; }
}
