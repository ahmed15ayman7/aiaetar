namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class CertificateDetailsDto
{
    public Guid Id { get; set; }
    public string? Serial { get; set; }
    public string? VerifyCode { get; set; }
    // The public verification page the QR code prints: {Urls:Site}/verify/{code}.
    public string? VerifyUrl { get; set; }
    public required string TemplateCode { get; set; }
    public required string TemplateName { get; set; }
    // The holder: Person or Facility, with the matching id set.
    public required string HolderType { get; set; }
    public Guid? PersonId { get; set; }
    public Guid? FacilityId { get; set; }
    public Guid? EnrollmentId { get; set; }
    public required string Status { get; set; }
    public int CurrentVersion { get; set; }
    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public string? SuspensionReason { get; set; }
    public DateTime? SuspendedAt { get; set; }
    public string? RevocationReason { get; set; }
    public DateTime? RevokedAt { get; set; }
    public required IReadOnlyList<CertificateVersionDto> Versions { get; set; }
    public required IReadOnlyList<CertificateEventDto> Events { get; set; }
}
