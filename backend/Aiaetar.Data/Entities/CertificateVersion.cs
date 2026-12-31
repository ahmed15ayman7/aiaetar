using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// One version's content, frozen when it's drafted: later edits to the person or program don't change it.
public class CertificateVersion
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid CertificateId { get; set; }
    public int Number { get; set; }
    public CertificateVersionState State { get; set; } = CertificateVersionState.Draft;

    // Snapshot.
    public required string HolderName { get; set; }
    public string? HolderNameAr { get; set; }
    public string? ProgramTitle { get; set; }
    public string? ProgramTitleAr { get; set; }
    public int? Hours { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }

    // The template's own fields, by key.
    public Dictionary<string, string> Fields { get; set; } = [];

    // Things an approver should look at (e.g. no Arabic name). A version with warnings is left out of bulk approval.
    public List<string> Warnings { get; set; } = [];

    // CERT-F02: the preparer confirms attendance and assessment were met; the system doesn't compute them.
    public bool EligibilityConfirmed { get; set; }

    // Corrections (v2+): why, and the supporting document (CERT-F06) — an uploaded file, plus an optional reference.
    public string? CorrectionReason { get; set; }
    public string? SupportingDocumentRef { get; set; }
    public Guid? SupportingDocumentFileId { get; set; }

    // The certificate designed outside the system, in one language or both. When set, the job signs these files
    // instead of printing the template.
    public Guid? SourceFileId { get; set; }
    public Guid? SourceFileArId { get; set; }

    public Guid PreparedById { get; set; }
    public DateTime PreparedAt { get; set; } = DateTime.UtcNow;
    public DateTime? SubmittedAt { get; set; }

    public Guid? DecidedById { get; set; }
    public DateTime? DecidedAt { get; set; }

    // Set when a delegate approved: the CEO the approval was made for. The printed signature stays the CEO's.
    public Guid? OnBehalfOfId { get; set; }
    public string? ReturnReason { get; set; }

    // The signed PDF and its fingerprint, made by the background job after approval.
    public PdfStatus PdfStatus { get; set; } = PdfStatus.None;
    public Guid? PdfFileId { get; set; }
    public string? PdfSha256 { get; set; }
    // The signed English copy, when both languages were uploaded; the one above is then the Arabic.
    public Guid? PdfEnFileId { get; set; }
    public string? PdfEnSha256 { get; set; }
    public int PdfAttempts { get; set; }
    public string? PdfError { get; set; }
    public DateTime? PdfRenderedAt { get; set; }

    // A PNG of the certificate with a "نسخة عرض" watermark, for the verification page. Made with the PDF.
    public Guid? PreviewFileId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Certificate? Certificate { get; set; }
}
