using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// One webhook to one endpoint, written in the same transaction as the change that caused it: the row is the outbox, so
// an event that was recorded always goes out and one that was rolled back never does.
public class WebhookDelivery
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid WebhookEndpointId { get; set; }
    public WebhookEndpoint WebhookEndpoint { get; set; } = null!;

    [MaxLength(60)]
    public required string EventType { get; set; }

    // The exact body that goes out, fixed when the change happens: a delivery says what it said, even if the record it
    // describes changes afterwards.
    [MaxLength(8000)]
    public required string Payload { get; set; }

    public WebhookDeliveryStatus Status { get; set; } = WebhookDeliveryStatus.Pending;

    public int Attempts { get; set; }
    public DateTime NextAttemptAt { get; set; }
    public DateTime? LastAttemptAt { get; set; }
    public int? ResponseStatus { get; set; }

    // The opening of the receiver's answer, so a failure can be read from the screen instead of from logs.
    [MaxLength(2000)]
    public string? ResponseBody { get; set; }

    public DateTime? DeliveredAt { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
