using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// An article sent through the public form. No account: the writer gets a tracking number and a private link, and an
// email at every change of stage.
public class MagazineSubmission
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    // MAG-2026-0007: the number the writer quotes.
    [MaxLength(24)]
    public required string TrackingNumber { get; set; }

    [MaxLength(200)]
    public required string FullName { get; set; }
    [MaxLength(200)]
    public required string Email { get; set; }

    [MaxLength(300)]
    public required string Title { get; set; }
    public Guid? CategoryId { get; set; }
    [MaxLength(2000)]
    public string? Summary { get; set; }

    // The current Word or PDF file.
    public Guid FileId { get; set; }

    // The private status link: only the hash is stored, so a database copy cannot be used to read anyone's file.
    [MaxLength(64)]
    public required string AccessTokenHash { get; set; }

    public bool ConsentAccepted { get; set; }

    public MagazineSubmissionStatus Status { get; set; } = MagazineSubmissionStatus.Received;

    // Set once the editor turns an accepted submission into an article.
    public Guid? ArticleId { get; set; }
    public Guid? IssueId { get; set; }

    [MaxLength(1000)]
    public string? DecisionNote { get; set; }

    public Guid? DecidedById { get; set; }
    public DateTime? DecidedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public List<MagazineSubmissionVersion> Versions { get; set; } = [];
    public List<MagazineSubmissionEvent> Events { get; set; } = [];
}

// Every file the writer has sent, oldest first: a revision never replaces the earlier version.
public class MagazineSubmissionVersion
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid SubmissionId { get; set; }
    public int VersionNumber { get; set; }
    public Guid FileId { get; set; }
    [MaxLength(500)]
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public MagazineSubmission? Submission { get; set; }
}

// The stage trail: what changed, when, by whom, with the note that went to the writer.
public class MagazineSubmissionEvent
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid SubmissionId { get; set; }
    public MagazineSubmissionStatus Status { get; set; }
    [MaxLength(1000)]
    public string? Note { get; set; }
    public Guid? ByUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public MagazineSubmission? Submission { get; set; }
}

// A newsletter subscriber. Double opt-in: nothing is sent until the address confirms, and every email carries the
// unsubscribe link.
public class MagazineSubscriber
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    [MaxLength(200)]
    public required string Email { get; set; }

    // The address in lower case, hashed, for lookups without keeping a second plain copy around.
    [MaxLength(64)]
    public required string EmailHash { get; set; }

    [MaxLength(64)]
    public string? ConfirmTokenHash { get; set; }
    public DateTime? ConfirmedAt { get; set; }

    [MaxLength(64)]
    public string? UnsubscribeTokenHash { get; set; }
    public DateTime? UnsubscribedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

// One day's count of one kind for one issue or one article. Incremented in the database, never read-modify-write.
public class MagazineMetric
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    // "issue:{guid}" or "article:{guid}": one key, so the daily upsert has a single conflict target.
    [MaxLength(60)]
    public required string Subject { get; set; }
    public Guid? IssueId { get; set; }
    public Guid? ArticleId { get; set; }
    public MagazineMetricKind Kind { get; set; }
    public DateOnly Day { get; set; }
    public int Count { get; set; }
}
