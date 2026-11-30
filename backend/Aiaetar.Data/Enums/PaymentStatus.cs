namespace Aiaetar.Data.Enums;

public enum PaymentStatus
{
    // Registered, nothing received yet.
    Unpaid,

    // A transfer receipt and reference are in; waiting for Dr. Farhat in "مستني اعتمادك".
    ReceiptSubmitted,

    // Payment confirmed: the only state that makes the trainee eligible for a certificate draft.
    Confirmed,

    // Receipt refused with a reason; the trainee submits a new one.
    Rejected,
}
