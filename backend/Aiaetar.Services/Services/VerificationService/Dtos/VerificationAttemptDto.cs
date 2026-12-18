namespace Aiaetar.Services.Services.VerificationService.Dtos;

public class VerificationAttemptDto
{
    public Guid Id { get; set; }
    public required string Method { get; set; }
    public required string Result { get; set; }
    public Guid? CertificateId { get; set; }
    public string? CertificateSerial { get; set; }
    public string? HolderName { get; set; }
    public string? Query { get; set; }
    public bool NameMismatch { get; set; }
    public string? IpMasked { get; set; }
    public string? Country { get; set; }
    public string? City { get; set; }
    public DateTime At { get; set; }
}
