namespace Aiaetar.Services.Services.BadgeService.Dtos;

public class BadgeQueryDto
{
    public Guid? FacilityId { get; set; }
    public string? Type { get; set; }
    public string? Status { get; set; }
    public string? Search { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}
