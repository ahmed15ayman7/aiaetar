namespace Aiaetar.Data.Enums;

// The same states a certificate goes through, so the register, the approval queue and the public page behave the
// same way for every kind of document.
public enum DocumentStatus
{
    Draft = 1,
    PendingApproval = 2,
    Issued = 3,
    Withdrawn = 4,
}
