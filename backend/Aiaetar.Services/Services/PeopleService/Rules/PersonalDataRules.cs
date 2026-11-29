using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.PeopleService.Rules;

// Normalizing before hashing makes "2900 1011 2345 14" and "29001011234514", or "01001234567" and
// "+20 100 123 4567", the same value — so the duplicate check and exact search can't be dodged by formatting.
public static class PersonalDataRules
{
    public static string NormalizeIdNumber(IdDocumentType type, string value) => type == IdDocumentType.NationalId
        ? new string(value.Where(char.IsAsciiDigit).ToArray())
        : new string(value.Where(char.IsAsciiLetterOrDigit).ToArray()).ToUpperInvariant();

    // The HMAC input. Passport numbers are assumed unique across countries in this registry; a clash surfaces as
    // the duplicate response, showing staff the existing person to review.
    public static string IdHashInput(IdDocumentType type, string normalizedNumber) => $"{type}:{normalizedNumber}";

    public static bool IsValidPassport(string normalized) => normalized.Length is >= 6 and <= 20;

    // E.164. Egyptian mobiles may be typed locally (01xxxxxxxxx); anything else needs its country code.
    public static string? NormalizePhone(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return null;

        var trimmed = value.Trim();
        var digits = new string(trimmed.Where(char.IsAsciiDigit).ToArray());
        if (trimmed.StartsWith("00"))
            digits = digits[2..];
        else if (!trimmed.StartsWith('+') && digits.Length == 11 && digits.StartsWith("01"))
            digits = "20" + digits[1..];
        else if (!trimmed.StartsWith('+'))
            return null;

        return digits.Length is >= 8 and <= 15 ? "+" + digits : null;
    }

    public static string PhoneHashInput(string normalizedPhone) => $"phone:{normalizedPhone}";

    // "29001011234514" → "2900••••••••14": enough to tell people apart in a list, not enough to misuse.
    public static string MaskIdNumber(string value) =>
        value.Length <= 6 ? new string('•', value.Length) : value[..4] + new string('•', value.Length - 6) + value[^2..];

    // "+201001234567" → "+2010•••••567".
    public static string MaskPhone(string value) =>
        value.Length <= 8 ? new string('•', value.Length) : value[..5] + new string('•', value.Length - 8) + value[^3..];
}
