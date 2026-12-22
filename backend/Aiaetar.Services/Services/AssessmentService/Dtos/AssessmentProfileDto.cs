namespace Aiaetar.Services.Services.AssessmentService.Dtos;

public class AssessmentProfileDto
{
    public Guid Id { get; set; }
    public string Number { get; set; } = string.Empty;
    public Guid FacilityId { get; set; }
    public string FacilityName { get; set; } = string.Empty;
    public string LeadAuditor { get; set; } = string.Empty;
    public DateOnly AuditDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public required AssessmentScoreDto Score { get; set; }
}
