using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.PeopleService.Rules;

// 14 digits: century (2 = 1900s, 3 = 2000s), YYMMDD, governorate, a 4-digit sequence whose last digit is odd
// for men and even for women, then a check digit. The ID alone gives birth date and gender (scope decision).
public static class EgyptianNationalId
{
    private static readonly HashSet<string> Governorates =
    [
        "01", "02", "03", "04", "11", "12", "13", "14", "15", "16", "17", "18", "19",
        "21", "22", "23", "24", "25", "26", "27", "28", "29", "31", "32", "33", "34", "35", "88",
    ];

    public static bool TryParse(string? value, out DateOnly birthDate, out Gender gender)
    {
        birthDate = default;
        gender = default;
        if (value is not { Length: 14 } || !value.All(char.IsAsciiDigit))
            return false;

        var century = value[0] switch { '2' => 1900, '3' => 2000, _ => 0 };
        if (century == 0 || !Governorates.Contains(value.Substring(7, 2)))
            return false;

        var year = century + int.Parse(value.AsSpan(1, 2));
        var month = int.Parse(value.AsSpan(3, 2));
        var day = int.Parse(value.AsSpan(5, 2));
        if (month is < 1 or > 12 || day < 1 || day > DateTime.DaysInMonth(year, month))
            return false;

        birthDate = new DateOnly(year, month, day);
        gender = (value[12] - '0') % 2 == 1 ? Gender.Male : Gender.Female;
        return true;
    }

    public static bool IsValid(string? value) => TryParse(value, out _, out _);
}
