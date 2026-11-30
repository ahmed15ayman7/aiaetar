namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class ProgramModuleDetailsDto
{
    public int Order { get; set; }
    public required string Title { get; set; }
    public string? TitleAr { get; set; }
    public int Hours { get; set; }
    public string? Objectives { get; set; }
    public string? ObjectivesAr { get; set; }
}
