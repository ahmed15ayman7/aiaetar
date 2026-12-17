using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// A category of the magazine, managed from the dashboard. The initial eight come from the scope.
public class MagazineCategory : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    [MaxLength(64)]
    public required string Slug { get; set; }
    [MaxLength(120)]
    public required string Name { get; set; }
    [MaxLength(120)]
    public string? NameAr { get; set; }

    public int Order { get; set; }
    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? DeletedAt { get; set; }
}

// One issue of the magazine: designed outside the system and uploaded as a PDF, with its cover and index.
public class MagazineIssue : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    // The printed issue number (1 for the first issue) and its month, which the public URL uses.
    public int Number { get; set; }
    public int Year { get; set; }
    public int Month { get; set; }

    [MaxLength(200)]
    public required string Title { get; set; }
    [MaxLength(200)]
    public string? TitleAr { get; set; }

    [MaxLength(300)]
    public string? CoverTopic { get; set; }
    [MaxLength(300)]
    public string? CoverTopicAr { get; set; }

    public Guid? CoverFileId { get; set; }
    public Guid? PdfFileId { get; set; }

    public MagazineIssueStatus Status { get; set; } = MagazineIssueStatus.Draft;

    // Scheduled for this instant (Cairo time at the dashboard, stored as UTC); publishing happens when the worker
    // reaches it, or immediately when the editor publishes by hand.
    public DateTime? ScheduledAt { get; set; }
    public DateTime? PublishedAt { get; set; }

    public Guid? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public List<MagazineIssuePage> Pages { get; set; } = [];
    public List<MagazineArticle> Articles { get; set; } = [];

    public DateTime? DeletedAt { get; set; }
}

// One page of an issue: the two WebP renditions the flipbook shows, and the text the search reads. Filled by the
// worker that processes the uploaded PDF.
public class MagazineIssuePage
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid IssueId { get; set; }
    public int PageNumber { get; set; }

    public Guid? ImageFileId { get; set; }
    public Guid? LargeImageFileId { get; set; }

    public string? Text { get; set; }

    public MagazineIssue? Issue { get; set; }
}

// An article of the issue, as a web page of its own: title, author, category, summary, body, image, and the link
// back to its page in the flipbook.
public class MagazineArticle : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid? IssueId { get; set; }
    public Guid? CategoryId { get; set; }

    // The public URL: /magazine/articles/{slug}.
    [MaxLength(160)]
    public required string Slug { get; set; }

    [MaxLength(300)]
    public required string Title { get; set; }
    [MaxLength(300)]
    public string? TitleAr { get; set; }

    [MaxLength(200)]
    public required string Author { get; set; }

    [MaxLength(1000)]
    public string? Summary { get; set; }
    [MaxLength(1000)]
    public string? SummaryAr { get; set; }

    public string? BodyHtml { get; set; }
    public string? BodyHtmlAr { get; set; }

    public Guid? ImageFileId { get; set; }

    // The page in the issue the reader opens when the article says "read it in the issue".
    public int? PageNumber { get; set; }

    public MagazineArticleStatus Status { get; set; } = MagazineArticleStatus.Draft;
    public DateTime? PublishedAt { get; set; }

    public Guid? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public MagazineIssue? Issue { get; set; }
    public MagazineCategory? Category { get; set; }

    public DateTime? DeletedAt { get; set; }
}
