namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class CertificateProfileDto
{
    public Guid Id { get; set; }
    public string? Serial { get; set; }
    public required string TemplateCode { get; set; }
    public required string TemplateName { get; set; }
    public required string HolderName { get; set; }
    public string? ProgramTitle { get; set; }

    // Draft, PendingApproval, Returned, Issued, Suspended, Revoked, Expired
    public required string Status { get; set; }
    public int CurrentVersion { get; set; }
    public bool HasPendingVersion { get; set; }
    public IReadOnlyList<string> Warnings { get; set; } = [];
    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public DateTime? SubmittedAt { get; set; }
}
