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

    // The supporting document (memo number, letter reference). Becomes a file upload with the Files feature.
    public string SupportingDocumentRef { get; set; } = string.Empty;
}
