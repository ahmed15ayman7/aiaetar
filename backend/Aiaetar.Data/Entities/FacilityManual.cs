using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// A facility's operating manual (one PDF), read page by page so the assistant can answer from it. A facility has at
// most one Ready manual; a newer upload is read beside it and takes its place only once it is ready.
public class FacilityManual
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid FacilityId { get; set; }
    public Guid FileId { get; set; }

    [MaxLength(200)]
    public required string FileName { get; set; }

    public ManualStatus Status { get; set; }

    // Why reading stopped; set only when Failed.
    public ManualFailure? Failure { get; set; }

    // Zero until the PDF has been opened.
    public int PageCount { get; set; }
    public int PagesRead { get; set; }

    // Failed tries at the next batch of pages, and when to try again. Reset by every batch that is saved.
    public int Attempts { get; set; }
    public DateTime NextAttemptAt { get; set; } = DateTime.UtcNow;

    public Guid UploadedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

// One page of a manual: its text, and the vector a question is compared with.
public class FacilityManualPage
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid ManualId { get; set; }
    public int Number { get; set; }
    public string Text { get; set; } = string.Empty;

    // False when the page holds something neither the PDF's text nor the picture reading could make out.
    public bool Readable { get; set; } = true;

    // 32-bit floats, as bytes. Null for a page with no text.
    public byte[]? Embedding { get; set; }
}
