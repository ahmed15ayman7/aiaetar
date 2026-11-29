using System.Text;

namespace Aiaetar.Services.Helper;

// One normalization for both what is stored (SearchText) and what is searched, so they always compare alike:
// Arabic hamza forms → ا, ة → ه, ى → ي, diacritics and tatweel removed, Latin lowercased, spaces collapsed.
public static class SearchNormalizer
{
    public static string Normalize(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        var builder = new StringBuilder(value.Length);
        var lastWasSpace = false;
        foreach (var c in value.Trim())
        {
            if (c is >= 'ً' and <= 'ٟ' or 'ٰ' or 'ـ')
                continue; // tashkeel, superscript alef, tatweel

            var mapped = c switch
            {
                'أ' or 'إ' or 'آ' or 'ٱ' => 'ا',
                'ة' => 'ه',
                'ى' => 'ي',
                'ؤ' => 'و',
                'ئ' => 'ي',
                _ => char.ToLowerInvariant(c),
            };

            if (char.IsWhiteSpace(mapped))
            {
                if (!lastWasSpace)
                    builder.Append(' ');
                lastWasSpace = true;
                continue;
            }

            builder.Append(mapped);
            lastWasSpace = false;
        }

        return builder.ToString();
    }
}
