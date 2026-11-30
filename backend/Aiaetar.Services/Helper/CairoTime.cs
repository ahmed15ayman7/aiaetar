namespace Aiaetar.Services.Helper;

// The institute works in Cairo time: "tomorrow" for reminders, 8 AM for the digest, dates printed in emails.
public static class CairoTime
{
    public static readonly TimeZoneInfo Zone = Find();

    public static DateTime FromUtc(DateTime utc) => TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Zone);

    public static DateTime ToUtc(DateTime cairo) => TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(cairo, DateTimeKind.Unspecified), Zone);

    // The container image installs tzdata; the fixed offset only covers a machine without it.
    private static TimeZoneInfo Find()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo");
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.CreateCustomTimeZone("Cairo+2", TimeSpan.FromHours(2), "Cairo", "Cairo");
        }
    }
}
