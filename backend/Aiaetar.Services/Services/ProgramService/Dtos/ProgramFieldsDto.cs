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

    // Null when nobody has given a figure yet. Nothing derives it from the duration in weeks.
    public int? Hours { get; set; }

    // The website's card: Onsite, Online or Blended; Basic, Intermediate or Advanced; and one of the site's five
    // buckets (Diploma, Short, Elearning, Leadership, Engineering). All optional - the site falls back rather than
    // refusing a program that has none of them.
    public string? Delivery { get; set; }
    public string? Level { get; set; }
    public string? SiteCategory { get; set; }
    public string? ImagePath { get; set; }

    // Certificate validity; null = never expires.
    public int? ValidityMonths { get; set; }

    // EGP
    public decimal Fee { get; set; }
}
