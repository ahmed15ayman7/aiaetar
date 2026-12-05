using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// One Excel upload of a cohort's trainees (scope "الإصدار الجماعي"). Checked row by row and previewed; once
// confirmed, a background job turns each good row into a draft sent for approval. A failed row never stops the rest.
public class BulkIssueJob
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid CohortId { get; set; }
    public Guid TemplateId { get; set; }

    // The template's own fields, the same for every row.
    public Dictionary<string, string> Fields { get; set; } = [];

    // The uploaded Excel file; read again when the job runs, so personal data isn't copied into the rows.
    public Guid FileId { get; set; }

    // The uploader's language ("ar" or "en"): row messages, including those written by the job, use it.
    [MaxLength(5)]
    public required string Language { get; set; }

    public BulkIssueStatus Status { get; set; } = BulkIssueStatus.Validated;

    public int TotalRows { get; set; }
    public int ProcessedRows { get; set; }
    public int SucceededRows { get; set; }
    public int FailedRows { get; set; }

    public Guid CreatedById { get; set; }
    public Guid? ConfirmedById { get; set; }
    public DateTime? ConfirmedAt { get; set; }
    public DateTime? CompletedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Cohort? Cohort { get; set; }
    public CertificateTemplate? Template { get; set; }
    public List<BulkIssueRow> Rows { get; set; } = [];
}
