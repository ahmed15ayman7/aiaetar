namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class BulkApproveItemDto
{
    public Guid CertificateId { get; set; }

    // Approved (WillApprove in a preview), Skipped
    public required string Outcome { get; set; }
    public string? ReasonCode { get; set; }
    public string? Serial { get; set; }
    public IReadOnlyList<string> Warnings { get; set; } = [];
}
