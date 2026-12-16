namespace Aiaetar.Data.Enums;

// The same shape as a certificate's life: a draft, an approval, then suspension or final withdrawal.
// "Expired" is not stored: an issued badge whose ExpiresAt has passed.
public enum BadgeStatus
{
    Draft,
    PendingApproval,
    Issued,
    Suspended,
    Withdrawn,
}
