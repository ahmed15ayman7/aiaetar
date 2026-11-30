namespace Aiaetar.WebAPI.Tests.Common;

// The real clock until a test sets one, so scheduled emails (8 AM digest, reminders) can be tested at any time of day.
public sealed class TestTimeProvider : TimeProvider
{
    public DateTimeOffset? Now { get; set; }

    public override DateTimeOffset GetUtcNow() => Now ?? base.GetUtcNow();
}
