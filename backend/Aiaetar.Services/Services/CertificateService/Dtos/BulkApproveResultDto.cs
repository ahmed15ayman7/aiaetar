namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class BulkApproveResultDto
{
    public int ApprovedCount { get; set; }
    public int SkippedCount { get; set; }
    public required IReadOnlyList<string> Templates { get; set; }
    public required IReadOnlyList<BulkApproveItemDto> Items { get; set; }
}
