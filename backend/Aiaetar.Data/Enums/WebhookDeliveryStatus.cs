namespace Aiaetar.Data.Enums;

public enum WebhookDeliveryStatus
{
    // Waiting for its next attempt, either the first one or a retry.
    Pending,

    // The receiver answered 2xx. Terminal.
    Succeeded,

    // Every attempt failed. Terminal, but stays visible and can be redelivered by hand.
    Failed,
}
