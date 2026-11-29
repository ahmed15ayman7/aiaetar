namespace Aiaetar.Services.Validators;

public static class TwoFactorCodeRules
{
    // Authenticator apps show "123 456"; spaces and dashes are allowed and stripped.
    public static bool IsSixDigits(string? code)
    {
        var cleaned = code?.Replace(" ", string.Empty).Replace("-", string.Empty);
        return cleaned is { Length: 6 } && cleaned.All(char.IsAsciiDigit);
    }
}
