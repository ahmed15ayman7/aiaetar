namespace Aiaetar.Services.Services.MagazineService.Dtos;

public class SubmitMagazineArticleDto
{
    public required string FullName { get; set; }
    public required string Email { get; set; }
    public required string Title { get; set; }
    public Guid? CategoryId { get; set; }
    public string? Summary { get; set; }

    // Word or PDF, up to 10 MB, uploaded through POST /api/v1/public/magazine/submissions/files first.
    public Guid FileId { get; set; }
    public bool ConsentAccepted { get; set; }
}

public class SubmitMagazineArticleResultDto
{
    // MAG-2026-0007: the number the writer quotes in any email.
    public string TrackingNumber { get; set; } = string.Empty;

    // The private status link. Shown once; the writer keeps it.
    public string StatusUrl { get; set; } = string.Empty;
}

public class AddSubmissionRevisionDto
{
    public Guid FileId { get; set; }
    public string? Note { get; set; }
}

public class MagazineSubmissionQueryDto
{
    public string? Status { get; set; }
    public Guid? CategoryId { get; set; }
    public string? Search { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public class DecideSubmissionDto
{
    // InReview, Accepted, RevisionsRequested or Rejected.
    public required string Status { get; set; }
    public string? Note { get; set; }
}

public class ScheduleSubmissionDto
{
    public Guid IssueId { get; set; }
}

public class MagazineSubmissionProfileDto
{
    public Guid Id { get; set; }
    public string TrackingNumber { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public Guid? CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? DecidedAt { get; set; }
    public int VersionCount { get; set; }
}

public class MagazineSubmissionDetailsDto : MagazineSubmissionProfileDto
{
    public string? Summary { get; set; }
    public Guid FileId { get; set; }
    public string? DecisionNote { get; set; }
    public Guid? ArticleId { get; set; }
    public Guid? IssueId { get; set; }
    public required IReadOnlyList<MagazineSubmissionVersionDto> Versions { get; set; }
    public required IReadOnlyList<MagazineSubmissionEventDto> Events { get; set; }
}

public class MagazineSubmissionVersionDto
{
    public int VersionNumber { get; set; }
    public Guid FileId { get; set; }
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class MagazineSubmissionEventDto
{
    public string Status { get; set; } = string.Empty;
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; }
}

// What the writer sees behind the private link: the stage, the trail and their own files.
public class PublicMagazineSubmissionDto
{
    public string TrackingNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? DecisionNote { get; set; }
    public DateTime CreatedAt { get; set; }
    public required IReadOnlyList<MagazineSubmissionVersionDto> Versions { get; set; }
    public required IReadOnlyList<MagazineSubmissionEventDto> Events { get; set; }
}

public class SubscribeDto
{
    public required string Email { get; set; }
}

public class RecordMagazineMetricDto
{
    public Guid? IssueId { get; set; }
    public Guid? ArticleId { get; set; }
    // View, Download or Print.
    public required string Kind { get; set; }
    public string? Country { get; set; }
}
