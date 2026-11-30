namespace Aiaetar.Services.Services.ProgramService.Dtos;

// The public site: published data only, every text resolved to the request language.
public class PublicProgramDto
{
    public required string Code { get; set; }
    public required string Title { get; set; }
    public string? Description { get; set; }
    public required string Category { get; set; }
    public int Hours { get; set; }
    public int? ValidityMonths { get; set; }
    public decimal Fee { get; set; }
    public required IReadOnlyList<PublicModuleDto> Modules { get; set; }
    public required IReadOnlyList<PublicCohortDto> OpenCohorts { get; set; }
}
