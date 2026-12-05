namespace Aiaetar.Data.Enums;

// The stages the scope names, in order: received, under review, then accepted, revisions required or rejected, then
// scheduled into an issue and published.
public enum MagazineSubmissionStatus
{
    Received = 1,
    InReview = 2,
    Accepted = 3,
    RevisionsRequested = 4,
    Rejected = 5,
    Scheduled = 6,
    Published = 7,
}

// What the counters count: a page view, a PDF download or a print of the issue.
public enum MagazineMetricKind
{
    View = 1,
    Download = 2,
    Print = 3,
}
