using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// What one attempt at a delivery did: when it started, how long it took, what came back. The response body is cut
// short and kept only so a person can see why a receiver refused us.
public class WebhookDeliveryAttempt
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid DeliveryId { get; set; }

    public int AttemptNumber { get; set; }

    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public int DurationMs { get; set; }

    public int? StatusCode { get; set; }

    [MaxLength(500)]
    public string? ResponseSnippet { get; set; }

    [MaxLength(500)]
    public string? Error { get; set; }
}
