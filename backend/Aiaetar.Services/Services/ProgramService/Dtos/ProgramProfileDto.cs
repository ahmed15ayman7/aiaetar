namespace Aiaetar.Services.Services.ProgramService.Dtos;

public class ProgramProfileDto
{
    public Guid Id { get; set; }
    public required string Code { get; set; }
    public required string Title { get; set; }
    public required string Category { get; set; }
    public required string Status { get; set; }
    public int? Hours { get; set; }
    public int? ValidityMonths { get; set; }
    public decimal Fee { get; set; }
    public string? Delivery { get; set; }
    public string? Level { get; set; }
    public required string SiteCategory { get; set; }
    public string? ImagePath { get; set; }
}
