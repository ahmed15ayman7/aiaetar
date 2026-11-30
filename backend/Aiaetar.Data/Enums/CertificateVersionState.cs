namespace Aiaetar.Data.Enums;

public enum CertificateVersionState
{
    Draft,
    PendingApproval,

    // Sent back by the approver with a reason; the preparer edits and resubmits.
    Returned,

    Approved,

    // An older approved version, replaced by a correction (v2…). Verification shows it as "older version".
    Superseded,
}
