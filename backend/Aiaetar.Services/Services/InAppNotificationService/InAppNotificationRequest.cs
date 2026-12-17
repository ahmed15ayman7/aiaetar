namespace Aiaetar.Services.Services.InAppNotificationService;

// Who is told: the people holding one permission right now, or one named person. Resolved to rows when the event is
// written, never on the wire, so a permission taken away cannot leave a live subscription delivering someone else's
// work.
public sealed record InAppNotificationAudience
{
    private InAppNotificationAudience()
    {
    }

    public string? PermissionCode { get; private init; }
    public Guid? UserId { get; private init; }

    // The person who did it: telling them about their own action is noise.
    public Guid? Except { get; private init; }

    public static InAppNotificationAudience ToPermission(string permissionCode, Guid? except = null) =>
        new() { PermissionCode = permissionCode, Except = except };

    public static InAppNotificationAudience ToUser(Guid userId) => new() { UserId = userId };
}

// One event, before it becomes one row per recipient.
public sealed record InAppNotificationRequest(
    string Type,
    InAppNotificationAudience Audience,
    string DedupeKey,
    Guid? RelatedId = null,
    IReadOnlyDictionary<string, string>? Payload = null);
