namespace Aiaetar.Services.Services.FacilityService.Dtos;

public class FacilityQueryDto
{
    public string? Search { get; set; }
    public bool? IsActive { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}
