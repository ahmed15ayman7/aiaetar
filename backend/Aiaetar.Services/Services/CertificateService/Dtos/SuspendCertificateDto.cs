namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class SuspendCertificateDto
{
    // MaterialChangeWithoutReassessment, SeriousNonconformity, StandardRevised, Misuse
    public string Reason { get; set; } = string.Empty;
    public string Note { get; set; } = string.Empty;
    public string TwoFactorCode { get; set; } = string.Empty;
}
