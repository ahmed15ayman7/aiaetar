namespace Aiaetar.Services.Services.ReportService.Dtos;

public class ReportsQueryDto
{
    // The year the figures are about. Omitted: the current year (UTC).
    public int? Year { get; set; }
}
