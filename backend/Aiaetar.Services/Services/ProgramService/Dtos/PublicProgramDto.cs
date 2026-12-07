namespace Aiaetar.Services.Services.ProgramService.Dtos;

// The public site: published data only, every text resolved to the request language.
public class PublicProgramDto
{
    public required string Code { get; set; }
    public required string Title { get; set; }
    public string? Description { get; set; }
    public required string Category { get; set; }

    // Null when no figure is recorded; the site shows no duration rather than a made-up one.
    public int? Hours { get; set; }
    public int? ValidityMonths { get; set; }

    // The fee stays in the payload because the catalogue will price programs later; the website renders no price.
    public decimal Fee { get; set; }

    // What the card draws, in the client's approved design.
    public required string SiteCategory { get; set; }
    public required string Delivery { get; set; }
    public string? Level { get; set; }
    public string? ImagePath { get; set; }
    public required IReadOnlyList<PublicModuleDto> Modules { get; set; }
    public required IReadOnlyList<PublicCohortDto> OpenCohorts { get; set; }
}
