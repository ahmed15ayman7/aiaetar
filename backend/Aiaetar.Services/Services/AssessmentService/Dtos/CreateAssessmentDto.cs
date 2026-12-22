namespace Aiaetar.Services.Services.AssessmentService.Dtos;

public class CreateAssessmentDto
{
    public Guid FacilityId { get; set; }

    // IntegratedInternalAudit, PreOperationReadiness or FollowUp.
    public required string Type { get; set; }

    // PreOperationHandover or InOperation.
    public required string Stage { get; set; }

    public DateOnly AuditDate { get; set; }
    public required string LeadAuditor { get; set; }
}
