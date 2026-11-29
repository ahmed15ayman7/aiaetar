using System.Globalization;

namespace Aiaetar.Services.Helper;

public static class LocalizedText
{
    public static bool IsArabic => CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "ar";

    // Resolves an (English, Arabic) pair to the one value the client sees (CLAUDE.md "Localization").
    public static string Pick(string english, string? arabic) =>
        IsArabic && !string.IsNullOrWhiteSpace(arabic) ? arabic : english;
}
