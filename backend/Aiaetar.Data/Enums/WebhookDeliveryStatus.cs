namespace Aiaetar.Data.Enums;

// Pending until the receiver answers 2xx. A failed attempt stays Pending with its next attempt due; once the attempts
// run out it is Failed for good and an admin can send it again by hand.
public enum WebhookDeliveryStatus
{
    Pending,
    Delivered,
    Failed
}
