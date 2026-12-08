using System.Globalization;

namespace Aiaetar.Services.Helper;

// Dates as people read them in each language: "30 نوفمبر 2026" / "30 November 2026" (Western digits in both,
// as on the certificates).
public static class DateText
{
    private static readonly string[] ArabicMonths =
        ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

    public static string Ar(DateTime date) => $"{date.Day} {ArabicMonths[date.Month - 1]} {date.Year}";

    public static string En(DateTime date) => date.ToString("d MMMM yyyy", CultureInfo.InvariantCulture);

    // Month and year only, for documents that print a period rather than a day: "ديسمبر 2026".
    public static string MonthYearAr(DateTime date) => $"{ArabicMonths[date.Month - 1]} {date.Year}";

    public static string Ar(DateOnly date) => Ar(date.ToDateTime(TimeOnly.MinValue));

    public static string En(DateOnly date) => En(date.ToDateTime(TimeOnly.MinValue));
}
