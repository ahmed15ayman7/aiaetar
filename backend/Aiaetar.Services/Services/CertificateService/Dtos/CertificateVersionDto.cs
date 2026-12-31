namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class CertificateVersionDto
{
    public int Number { get; set; }
    public required string State { get; set; }
    public required string HolderName { get; set; }
    public string? HolderNameAr { get; set; }
    public string? ProgramTitle { get; set; }
    public string? ProgramTitleAr { get; set; }
    public int? Hours { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public required IReadOnlyDictionary<string, string> Fields { get; set; }
    public required IReadOnlyList<string> Warnings { get; set; }
    public bool EligibilityConfirmed { get; set; }
    public string? CorrectionReason { get; set; }
    public string? SupportingDocumentRef { get; set; }
    public Guid? SupportingDocumentFileId { get; set; }

    public Guid? SourceFileId { get; set; }
    public Guid? SourceFileArId { get; set; }

    // A second, English PDF beside the main one: GET /{id}/pdf?lang=en.
    public bool HasPdfEn { get; set; }

    // The signed PDF: None until approved, then Pending → Rendered (or Failed after 5 attempts).
    public required string PdfStatus { get; set; }
    public string? PdfSha256 { get; set; }
    public DateTime? PdfRenderedAt { get; set; }
    public Guid PreparedById { get; set; }
    public DateTime PreparedAt { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public Guid? DecidedById { get; set; }
    public DateTime? DecidedAt { get; set; }
    public Guid? OnBehalfOfId { get; set; }
    public string? ReturnReason { get; set; }
}
