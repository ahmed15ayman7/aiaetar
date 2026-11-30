namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class BulkApproveDto
{
    public List<Guid> CertificateIds { get; set; } = [];
    public string TwoFactorCode { get; set; } = string.Empty;
}
