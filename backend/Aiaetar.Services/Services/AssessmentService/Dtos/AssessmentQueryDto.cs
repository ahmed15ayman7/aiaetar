namespace Aiaetar.Services.Services.AssessmentService.Dtos;

public class AssessmentQueryDto
{
    public Guid? FacilityId { get; set; }
    public string? Status { get; set; }
    public string? Search { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}
