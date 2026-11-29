namespace Aiaetar.Services.Validators;

// Mirrors the Identity password options set in IdentityServiceExtension, so a validator rejects early with a clear message.
public static class PasswordRules
{
    public const int MinimumLength = 12;
}
