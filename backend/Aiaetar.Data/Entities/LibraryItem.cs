using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// One of the institute's own documents — a guide, a policy, a form or a report — as it appears in the library.
// The document itself is a StoredFile in the Library bucket; this row is what the grid shows and how it is filed.
public class LibraryItem : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    [MaxLength(200)]
    public required string Title { get; set; }

    [MaxLength(200)]
    public string? TitleAr { get; set; }

    public LibraryKind Kind { get; set; }

    [MaxLength(1000)]
    public string? Summary { get; set; }

    // The stored file this row points at. Required: a library entry with no document is not a library entry.
    public Guid FileId { get; set; }

    // What the grid shows under the title. Null when nobody has counted the pages.
    public int? PageCount { get; set; }

    public Guid? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public StoredFile? File { get; set; }

    public DateTime? DeletedAt { get; set; }
}
