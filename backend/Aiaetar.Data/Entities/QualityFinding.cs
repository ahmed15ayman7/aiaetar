using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// A nonconformity, observation or improvement opportunity against a facility, from an assessment item or on its own.
// It closes only on evidence, verified by someone other than the person who recorded that evidence.
public class QualityFinding
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid FacilityId { get; set; }
    public Guid? AssessmentId { get; set; }

    // The assessment item it came from (1 to 78), when there is one.
    public int? ItemPosition { get; set; }

    // "NCR-2026-0007"; observations use OBS and opportunities OFI. Unique.
    [MaxLength(32)]
    public required string Number { get; set; }

    // Fixed once recorded, because the number carries it.
    public FindingClass Class { get; set; }

    public FindingStatus Status { get; set; } = FindingStatus.Open;

    // The reference requirement and the objective evidence it was raised on.
    public required string Requirement { get; set; }
    public required string Evidence { get; set; }

    public required string Responsible { get; set; }
    public DateOnly? DueOn { get; set; }

    // The facility's own department it was handed to in the portal, and the note that went with it.
    public Guid? DepartmentId { get; set; }
    public string? DepartmentNote { get; set; }

    // What was done about it, and the proof.
    public string? Resolution { get; set; }
    public Guid? ResolutionFileId { get; set; }
    public Guid? ResolvedById { get; set; }
    public DateTime? ResolvedAt { get; set; }

    public string? VerificationNote { get; set; }
    public Guid? VerifiedById { get; set; }
    public DateTime? ClosedAt { get; set; }

    public Guid? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public Facility? Facility { get; set; }
    public FacilityDepartment? Department { get; set; }
    public FacilityAssessment? Assessment { get; set; }
}
