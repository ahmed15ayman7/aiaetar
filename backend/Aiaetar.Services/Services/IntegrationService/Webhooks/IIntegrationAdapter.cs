namespace Aiaetar.Services.Services.IntegrationService.Webhooks;

// One way of handing an event to an outside system. The webhook is the first implementation; a payment gateway or an
// LMS is another class and another registration, with nothing else in the system changing.
public interface IIntegrationAdapter
{
    // The name a subscription records, so a delivery always says which adapter sent it.
    string Name { get; }

    Task<AdapterResponse> SendAsync(WebhookMessage message, CancellationToken cancellationToken = default);
}

public sealed record WebhookMessage(
    Guid DeliveryId,
    Guid EndpointId,
    string Url,
    string SigningSecret,
    string EventType,
    string Payload,
    DateTime OccurredAt);

// What came back: the status the receiver answered and the opening of its body, kept for the delivery record.
public sealed record AdapterResponse(int? StatusCode, string? Body, string? Error)
{
    public bool Delivered => StatusCode is >= 200 and < 300;

    public static AdapterResponse FromStatus(int status, string? body) => new(status, body, null);

    public static AdapterResponse Failed(string error) => new(null, null, error);
}
