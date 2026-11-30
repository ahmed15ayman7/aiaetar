namespace Aiaetar.Services.Services.ProgramService.Dtos;

public abstract class ProgramFieldsDto
{
    // e.g. "PRG-DIP-001"
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? TitleAr { get; set; }
    public string? Description { get; set; }
    public string? DescriptionAr { get; set; }

    // Diploma, Course, Online, Workshop
    public string Category { get; set; } = string.Empty;

    // Draft, Published, Archived
    public string Status { get; set; } = "Draft";
    public int Hours { get; set; }

    // Certificate validity; null = never expires.
    public int? ValidityMonths { get; set; }

    // EGP
    public decimal Fee { get; set; }
}
