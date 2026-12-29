namespace Aiaetar.Services.Services.AssessmentService.Dtos;

public class FindingQueryDto
{
    public Guid? FacilityId { get; set; }
    public string? Class { get; set; }
    public string? Status { get; set; }
    public string? Search { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public class FindingDto
{
    public Guid Id { get; set; }
    public string Number { get; set; } = string.Empty;
    public Guid FacilityId { get; set; }
    public string FacilityName { get; set; } = string.Empty;
    public Guid? AssessmentId { get; set; }
    public string? AssessmentNumber { get; set; }
    public int? ItemPosition { get; set; }
    public string? ItemText { get; set; }
    public string Class { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Requirement { get; set; } = string.Empty;
    public string Evidence { get; set; } = string.Empty;
    public string Responsible { get; set; } = string.Empty;
    // The facility's own department, once its manager assigned it.
    public string? Department { get; set; }
    public DateOnly? DueOn { get; set; }
    public bool Overdue { get; set; }
    public string? Resolution { get; set; }
    public Guid? ResolutionFileId { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public string? VerificationNote { get; set; }
    public DateTime? ClosedAt { get; set; }
    public DateTime CreatedAt { get; set; }

    // The signed-in user recorded the closing evidence, so someone else has to verify it.
    public bool ResolvedByCaller { get; set; }
}

public class CreateFindingDto
{
    public Guid FacilityId { get; set; }
    public Guid? AssessmentId { get; set; }
    public int? ItemPosition { get; set; }

    // Major, Minor, Observation or Opportunity.
    public required string Class { get; set; }
    public required string Requirement { get; set; }
    public required string Evidence { get; set; }
    public required string Responsible { get; set; }

    // Required for Major and Minor.
    public DateOnly? DueOn { get; set; }
}

public class UpdateFindingDto
{
    public required string Requirement { get; set; }
    public required string Evidence { get; set; }
    public required string Responsible { get; set; }
    public DateOnly? DueOn { get; set; }
}

public class ResolveFindingDto
{
    public required string Resolution { get; set; }

    // The proof, uploaded with POST /assessments/files.
    public Guid FileId { get; set; }
}

public class VerifyFindingDto
{
    // False sends it back to open, including a closed finding whose fix turned out not to work.
    public bool Effective { get; set; }
    public string? Note { get; set; }
}
