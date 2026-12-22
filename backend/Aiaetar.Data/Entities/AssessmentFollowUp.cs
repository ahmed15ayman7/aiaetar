using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// A date after the audit: a field visit, a register update, the readiness meeting, the annual review.
public class AssessmentFollowUp
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid AssessmentId { get; set; }
    public FollowUpKind Kind { get; set; }
    public DateOnly DueOn { get; set; }
    public string? Note { get; set; }
    public DateTime? DoneAt { get; set; }

    public FacilityAssessment? Assessment { get; set; }
}
