namespace Aiaetar.Data.Enums;

// What goes first when the daily sending limit is close: sign-in and security mail never waits behind reminders.
public enum EmailPriority
{
    High = 0,
    Normal = 1,
    Low = 2,
}
