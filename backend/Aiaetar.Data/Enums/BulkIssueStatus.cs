namespace Aiaetar.Data.Enums;

public enum BulkIssueStatus
{
    // Uploaded and checked row by row; waiting for the preparer to confirm.
    Validated,

    // Confirmed; the background job hasn't picked it up yet.
    Queued,

    Running,
    Completed,
}
