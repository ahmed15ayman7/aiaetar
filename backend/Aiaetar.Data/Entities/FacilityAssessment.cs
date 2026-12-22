using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// An internal audit of a facility's integrated management systems (form FAR): 78 items in 11 groups, seven readiness
// gates and one decision. The items, gates and rules live in AssessmentCatalog and AssessmentScoring; a row here holds
// only what the auditors recorded. It is an internal report, never an ISO certificate.
public class FacilityAssessment : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid FacilityId { get; set; }

    // "FAR-2026-014", taken when the assessment is created. Unique.
    [MaxLength(32)]
    public required string Number { get; set; }

    public AssessmentType Type { get; set; }
    public ProjectStage Stage { get; set; }
    public AssessmentStatus Status { get; set; } = AssessmentStatus.Draft;
    public DateOnly AuditDate { get; set; }
    public required string LeadAuditor { get; set; }

    // Printed as Rev.00, Rev.01...
    public int Revision { get; set; }

    // The parties an item can be assigned to.
    public string? Owner { get; set; }
    public string? Operator { get; set; }
    public string? FacilitiesManager { get; set; }

    // Codes from AssessmentCatalog.Standards.
    public List<string> Standards { get; set; } = [];

    // Scope areas that don't apply, each with the written reason: area code → reason.
    public Dictionary<string, string> ExcludedAreas { get; set; } = [];

    // The corrective plan's ten actions are fixed (AssessmentCatalog.PlanActions); these are who and when.
    public List<AssessmentPlanRow> Plan { get; set; } = [];

    public string? Conclusion { get; set; }
    public string? ReturnReason { get; set; }

    public Guid? CreatedById { get; set; }
    public Guid? SubmittedById { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public Guid? ReviewedById { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public Guid? ApprovedById { get; set; }
    public DateTime? ApprovedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Two people signing or returning at once: the second one loses.
    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public Facility? Facility { get; set; }
    public ICollection<AssessmentItem> Items { get; set; } = [];
    public ICollection<AssessmentFollowUp> FollowUps { get; set; } = [];
    public ICollection<QualityFinding> Findings { get; set; } = [];
    public ReadinessMeasurement? Measurement { get; set; }

    public DateTime? DeletedAt { get; set; }
}

public class AssessmentPlanRow
{
    public int Position { get; set; }
    public string? Responsible { get; set; }
    public DateOnly? DueOn { get; set; }
}
