using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// One row per change or event (scope "سجل التدقيق"). Append-only: a database trigger refuses UPDATE and DELETE
// (migration AddAuditLog), and nothing in the application ever changes one.
public class AuditEntry
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public DateTime At { get; set; } = DateTime.UtcNow;

    // Null for the system itself (background jobs, startup seeding) and anonymous callers.
    public Guid? ActorId { get; set; }

    [MaxLength(64)]
    public string? IpAddress { get; set; }

    // Every change saved by one request shares it, so a bulk action reads as one operation.
    [MaxLength(64)]
    public string? OperationId { get; set; }

    // Created / Updated / Deleted for data changes; an event name otherwise (SignedIn, SignInFailed, ...).
    [MaxLength(48)]
    public required string Action { get; set; }

    // e.g. "Certificate", "Person", "UserPermission".
    [MaxLength(64)]
    public required string Entity { get; set; }

    [MaxLength(80)]
    public string? EntityId { get; set; }

    // Field → [before, after]. Sensitive values are masked; a created row has only "after", a deleted one "before".
    public Dictionary<string, string?[]> Changes { get; set; } = [];
}
