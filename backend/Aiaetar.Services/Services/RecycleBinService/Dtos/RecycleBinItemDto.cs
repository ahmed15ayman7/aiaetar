namespace Aiaetar.Services.Services.RecycleBinService.Dtos;

public class RecycleBinItemDto
{
    // Which register it came from: person, facility, badge, document, program, cohort, library, expense,
    // certificate, magazine-category, magazine-issue, magazine-article.
    public string Kind { get; set; } = string.Empty;
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public DateTime DeletedAt { get; set; }
}
