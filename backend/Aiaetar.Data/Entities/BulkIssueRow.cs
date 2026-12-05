using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// What became of one row of a bulk-issue file. Holds only what the preview shows: the name and a masked ID.
public class BulkIssueRow
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid JobId { get; set; }

    // The row number in the sheet, header being row 1.
    public int RowNumber { get; set; }

    [MaxLength(200)]
    public string? FullName { get; set; }

    [MaxLength(200)]
    public string? FullNameAr { get; set; }

    [MaxLength(64)]
    public string? IdNumberMasked { get; set; }

    public BulkIssueRowStatus Status { get; set; }

    // Why the row was refused, failed or flagged, in English and in Arabic (same order); read in the reader's language.
    public List<string> Problems { get; set; } = [];
    public List<string> ProblemsAr { get; set; } = [];

    public Guid? PersonId { get; set; }
    public Guid? CertificateId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
