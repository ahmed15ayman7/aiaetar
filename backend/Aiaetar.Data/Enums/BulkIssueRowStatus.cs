namespace Aiaetar.Data.Enums;

public enum BulkIssueRowStatus
{
    // Passed every check.
    Ready,

    // Will be issued, but the draft carries a warning for review (e.g. the name differs from the person on file).
    Warning,

    // Failed a check: skipped, listed in the error report.
    Invalid,

    // Draft created and sent for approval.
    Succeeded,

    // Was good at preview but failed when issued.
    Failed,
}
