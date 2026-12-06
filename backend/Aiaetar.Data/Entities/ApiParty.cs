using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// An external system we hand credentials to: a partner's ERP, an LMS, a payment gateway. It is an organisation, not a
// person: it has no login, no password and no role, only API keys and webhook endpoints. What it may read is decided
// by the scopes on each key, never by a role.
public class ApiParty
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    [MaxLength(200)]
    public required string Name { get; set; }

    [MaxLength(200)]
    public string? NameAr { get; set; }

    [MaxLength(500)]
    public string? Description { get; set; }

    // Suspending a party stops every key and every delivery at once, without revoking them one by one.
    public bool IsActive { get; set; } = true;

    public Guid CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<ApiKey> Keys { get; set; } = [];
    public List<WebhookEndpoint> Endpoints { get; set; } = [];
}
