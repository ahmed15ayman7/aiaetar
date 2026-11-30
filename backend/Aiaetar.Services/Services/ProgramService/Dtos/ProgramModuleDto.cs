namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class ProgramModuleDto
{
    public string Title { get; set; } = string.Empty;
    public string? TitleAr { get; set; }
    public int Hours { get; set; }
    public string? Objectives { get; set; }
    public string? ObjectivesAr { get; set; }
}
