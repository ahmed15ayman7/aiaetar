namespace Aiaetar.Services.Services.VerificationService.Dtos;

// One bar of "most verified certificates": which certificate, whose, and how many checks in the period.
public class MostVerifiedCertificateDto
{
    public Guid CertificateId { get; set; }
    public string? Serial { get; set; }
    public string? HolderName { get; set; }
    public int Count { get; set; }
}

public class VerifiedCertificatesQueryDto
{
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
    public int Take { get; set; } = 10;
}
