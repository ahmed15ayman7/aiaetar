namespace Aiaetar.Services.Validators;

public static class UserFieldRules
{
    public static bool IsKnownLanguage(string? value) => value is "ar" or "en";
}
