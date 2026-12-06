using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Security;

namespace Aiaetar.Data.Entities;

// Where a party wants to be told about an event. The URL must be https and must resolve to a public address, checked
// when it is saved and again at every delivery, so a partner cannot point us at our own network.
public class WebhookEndpoint
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid PartyId { get; set; }

    [MaxLength(500)]
    public required string Url { get; set; }

    // The HMAC signing secret. Unlike an API key it has to be readable at send time, so it is encrypted at rest rather
    // than hashed. Shown once at creation.
    [Encrypted]
    public required string Secret { get; set; }

    // Rotation keeps the old secret valid for a short overlap so a receiver can switch over without a gap.
    [Encrypted]
    public string? PreviousSecret { get; set; }

    public DateTime? PreviousSecretExpiresAt { get; set; }

    // The event types this endpoint subscribed to, e.g. certificate.issued.
    public List<string> Events { get; set; } = [];

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public Guid CreatedById { get; set; }

    public ApiParty? Party { get; set; }
    public List<WebhookDelivery> Deliveries { get; set; } = [];
}
