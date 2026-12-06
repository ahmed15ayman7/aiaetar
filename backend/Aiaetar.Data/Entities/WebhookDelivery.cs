using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// One event going to one endpoint. The payload is snapshotted here, so a retry sends exactly what the first attempt
// sent even if the record behind it changed since. Every attempt is its own row: a failure is recorded, not dropped.
public class WebhookDelivery
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid EndpointId { get; set; }

    [MaxLength(100)]
    public required string EventType { get; set; }

    // The exact JSON body sent, public fields only.
    public required string Payload { get; set; }

    public WebhookDeliveryStatus Status { get; set; } = WebhookDeliveryStatus.Pending;

    public int AttemptCount { get; set; }

    // Null once terminal.
    public DateTime? NextAttemptAt { get; set; }
    public DateTime? LastAttemptAt { get; set; }

    public int? LastStatusCode { get; set; }

    [MaxLength(500)]
    public string? LastError { get; set; }

    // Same event to the same endpoint twice is a bug; this keeps it from being sent twice.
    [MaxLength(200)]
    public required string DedupeKey { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }

    public WebhookEndpoint? Endpoint { get; set; }
    public List<WebhookDeliveryAttempt> Attempts { get; set; } = [];
}
