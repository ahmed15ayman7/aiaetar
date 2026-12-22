namespace Aiaetar.Data.Enums;

// The three signatures in order: the lead auditor submits, quality control reviews, the executive director approves.
public enum AssessmentStatus
{
    Draft,
    PendingReview,
    PendingApproval,
    Approved,
}
