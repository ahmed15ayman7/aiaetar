namespace Aiaetar.Services.Services.VerificationService.Dtos;

// The verification log (CERT-F09). From/To are whole days (UTC, like the certificate filters).
public class VerificationAttemptQueryDto
{
    public string? Result { get; set; }
    public Guid? CertificateId { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 50;
}
