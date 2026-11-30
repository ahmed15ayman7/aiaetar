namespace Aiaetar.Services.Services.VerificationService.Dtos;

public class VerificationReportQueryDto
{
    // New or Reviewed; all when empty.
    public string? Status { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}
