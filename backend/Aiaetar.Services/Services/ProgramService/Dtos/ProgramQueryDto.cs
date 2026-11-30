namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class ProgramQueryDto
{
    public string? Search { get; set; }
    public string? Category { get; set; }
    public string? Status { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}
