using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Security;

namespace Aiaetar.Data.Entities;

// Where a party wants to hear about a change. The secret signs every delivery, so the receiver can tell a real call
// from anyone who found the URL.
public class WebhookEndpoint
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid ApiClientId { get; set; }
    public ApiClient ApiClient { get; set; } = null!;

    [MaxLength(500)]
    public required string Url { get; set; }

    [MaxLength(200)]
    public string? Description { get; set; }

    // Encrypted at rest like the other secrets in this system; it is shown once when the endpoint is created.
    [Encrypted]
    [MaxLength(400)]
    public required string Secret { get; set; }

    // The event types this endpoint asked for. An endpoint subscribed to nothing receives nothing.
    public List<string> Events { get; set; } = [];

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; }
    public Guid? CreatedByUserId { get; set; }
    public DateTime UpdatedAt { get; set; }
}
