using Aiaetar.Services.Helper;

namespace Aiaetar.Services.Services.VerificationService;

// Scope: the first name typed must match the holder's, in Arabic or English, ignoring hamza forms, ة/ه, ى/ي,
// diacritics and case. Compound first names count either way: "عبد الله" and "عبدالله" both match "عبد الله محمد".
public static class NameMatcher
{
    public static bool FirstNameMatches(string typed, params string?[] fullNames)
    {
        var input = SearchNormalizer.Normalize(typed).Replace(" ", string.Empty);
        if (input.Length < 2)
            return false;

        foreach (var name in fullNames)
        {
            var words = SearchNormalizer.Normalize(name).Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (words.Length == 0)
                continue;
            if (input == words[0] || (words.Length > 1 && input == words[0] + words[1]))
                return true;
        }

        return false;
    }
}
