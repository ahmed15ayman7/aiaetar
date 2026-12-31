namespace Aiaetar.Services.Services.CertificateService.Dtos;

// A correction of an issued certificate (CERT-F06): same serial and QR, new version, approved again.
// Only the values given change; the rest carry over from the current version.
public class CorrectionDto
{
    public string? HolderName { get; set; }
    public string? HolderNameAr { get; set; }
    public string? ProgramTitle { get; set; }
    public string? ProgramTitleAr { get; set; }
    public int? Hours { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public Dictionary<string, string>? Fields { get; set; }

    public string Reason { get; set; } = string.Empty;

    // CERT-F06: the supporting document, uploaded first with POST /certificates/files. Required.
    public Guid? SupportingDocumentFileId { get; set; }

    // The corrected files. Required in every language the current version was uploaded in.
    public Guid? SourceFileId { get; set; }
    public Guid? SourceFileArId { get; set; }

    // Optional reference printed on it (memo number, letter reference).
    public string? SupportingDocumentRef { get; set; }
}
