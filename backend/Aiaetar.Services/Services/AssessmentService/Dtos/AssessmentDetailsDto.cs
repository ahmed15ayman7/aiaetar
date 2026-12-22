namespace Aiaetar.Services.Services.AssessmentService.Dtos;

public class AssessmentDetailsDto : AssessmentProfileDto
{
    public string Type { get; set; } = string.Empty;
    public string Stage { get; set; } = string.Empty;
    public int Revision { get; set; }
    public string? Owner { get; set; }
    public string? Operator { get; set; }
    public string? FacilitiesManager { get; set; }
    public string? Conclusion { get; set; }
    public string? ReturnReason { get; set; }
    public required IReadOnlyList<AssessmentStandardDto> Standards { get; set; }
    public required IReadOnlyList<AssessmentAreaDto> Areas { get; set; }
    public required IReadOnlyList<AssessmentGroupDto> Groups { get; set; }
    public required IReadOnlyList<string> GateNames { get; set; }
    public required IReadOnlyList<AssessmentPlanRowDto> Plan { get; set; }
    public required IReadOnlyList<FollowUpDto> FollowUps { get; set; }
    public required IReadOnlyList<FindingDto> Findings { get; set; }

    // Lead auditor, quality control, executive director; At is null until each one signs.
    public required IReadOnlyList<AssessmentSignatureDto> Signatures { get; set; }

    // Whether the signed-in user is one of the auditors, who can't sign the two later steps.
    public bool CallerIsAuditor { get; set; }

    // Set once the readiness measurement of this assessment has been opened.
    public string? MeasurementNumber { get; set; }
}

public class AssessmentStandardDto
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public bool Applies { get; set; }
}

public class AssessmentAreaDto
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;

    // Set when the area is out of scope.
    public string? ExcludedReason { get; set; }
}

public class AssessmentGroupDto
{
    public string Name { get; set; } = string.Empty;
    public required IReadOnlyList<AssessmentItemDto> Items { get; set; }
}

public class AssessmentItemDto
{
    public int Position { get; set; }
    public string Text { get; set; } = string.Empty;
    public string Party { get; set; } = string.Empty;
    public bool Critical { get; set; }
    public string? Result { get; set; }
    public string? Note { get; set; }
    public Guid? EvidenceFileId { get; set; }
}

public class AssessmentPlanRowDto
{
    public int Position { get; set; }
    public string Action { get; set; } = string.Empty;
    public bool Critical { get; set; }
    public string Responsible { get; set; } = string.Empty;
    public DateOnly? DueOn { get; set; }
}

public class FollowUpDto
{
    public Guid Id { get; set; }
    public string Kind { get; set; } = string.Empty;
    public DateOnly DueOn { get; set; }
    public string? Note { get; set; }
    public DateTime? DoneAt { get; set; }
}

public class AssessmentSignatureDto
{
    public string Role { get; set; } = string.Empty;
    public string? Name { get; set; }
    public DateTime? At { get; set; }
}
