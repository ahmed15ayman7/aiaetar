namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class RevokeCertificateDto
{
    // Forgery, MaterialError, NotEligible, AdministrativeDecision
    public string Reason { get; set; } = string.Empty;
    public string Note { get; set; } = string.Empty;
    public string TwoFactorCode { get; set; } = string.Empty;
}
