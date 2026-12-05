namespace Aiaetar.Services.Services.CertificateService.Dtos;

// The register's filters, exported as they are on screen; exporting asks for a fresh 2FA code (scope: step-up).
public class ExportCertificatesDto : CertificateQueryDto
{
    public string TwoFactorCode { get; set; } = string.Empty;
}
