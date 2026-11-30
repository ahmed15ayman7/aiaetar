namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class ReinstateCertificateDto
{
    // The documented decision to lift the suspension.
    public string Note { get; set; } = string.Empty;
    public string TwoFactorCode { get; set; } = string.Empty;
}
