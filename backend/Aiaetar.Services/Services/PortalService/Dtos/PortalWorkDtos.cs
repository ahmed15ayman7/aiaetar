namespace Aiaetar.Services.Services.PortalService.Dtos;

public class PortalFindingDto
{
    public Guid Id { get; set; }
    public required string Number { get; set; }
    public required string Class { get; set; }
    public required string Status { get; set; }
    public required string Requirement { get; set; }
    public required string Evidence { get; set; }
    public string? ItemText { get; set; }
    public string? AssessmentNumber { get; set; }
    public DateOnly? DueOn { get; set; }
    public bool Overdue { get; set; }
    public Guid? DepartmentId { get; set; }
    public string? Department { get; set; }
    public string? DepartmentNote { get; set; }
    public string? Resolution { get; set; }
    public bool HasFile { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public string? VerificationNote { get; set; }
    public DateTime? ClosedAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class AssignFindingDto
{
    // Null takes it back from every department.
    public Guid? DepartmentId { get; set; }
    public string? Note { get; set; }
}

// The text beside an uploaded evidence file (multipart form).
public class PortalResolveFindingDto
{
    public string Resolution { get; set; } = string.Empty;
}

public class PortalBadgesDto
{
    public required IReadOnlyList<PortalBadgeDto> Badges { get; set; }
    public required IReadOnlyList<PortalCertificateDto> Certificates { get; set; }
}

public class PortalBadgeDto
{
    public Guid Id { get; set; }
    public required string Type { get; set; }
    public required string TypeName { get; set; }
    public string? Scope { get; set; }
    public string? Number { get; set; }
    public string? VerifyUrl { get; set; }
    public required string Status { get; set; }
    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public required IReadOnlyList<PortalConditionDto> Conditions { get; set; }
}

public class PortalConditionDto
{
    public int Position { get; set; }
    public required string Title { get; set; }

    // Missing, Sent (waiting for the institute) or Accepted.
    public required string State { get; set; }
    public DateTime? SentAt { get; set; }
}

public class PortalCertificateDto
{
    public Guid Id { get; set; }
    public required string Title { get; set; }
    public string? Serial { get; set; }
    public required string Status { get; set; }
    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public string? VerifyUrl { get; set; }
    public bool HasFile { get; set; }
}

public class PortalDocumentDto
{
    public Guid Id { get; set; }
    public required string Title { get; set; }
    public required string KindName { get; set; }
    public string? Number { get; set; }
    public DateTime? IssuedAt { get; set; }
    public bool HasFile { get; set; }
}

public class PortalTrainingDto
{
    public required IReadOnlyList<PortalCohortDto> Cohorts { get; set; }
    public required IReadOnlyList<PortalTraineeDto> Trainees { get; set; }
}

public class PortalCohortDto
{
    public Guid Id { get; set; }
    public required string Code { get; set; }
    public required string Program { get; set; }
    public required string Status { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string? Location { get; set; }
}

public class PortalTraineeDto
{
    public Guid Id { get; set; }
    public Guid CohortId { get; set; }

    // One person in several cohorts keeps one id.
    public Guid PersonId { get; set; }
    public required string Name { get; set; }
    public Guid? DepartmentId { get; set; }

    // Registered or Completed.
    public required string Status { get; set; }
}

public class SetTraineeDepartmentDto
{
    public Guid? DepartmentId { get; set; }
}

public class PortalPaymentsDto
{
    public required IReadOnlyList<PortalPaymentDto> Payments { get; set; }
    public string? ContractNumber { get; set; }
    public DateOnly? ContractStartsOn { get; set; }
    public DateOnly? ContractEndsOn { get; set; }
}

public class PortalPaymentDto
{
    public Guid CohortId { get; set; }
    public required string Code { get; set; }
    public required string Program { get; set; }
    public DateOnly StartDate { get; set; }
    public decimal Amount { get; set; }

    // Due, Sent (a receipt waits for the institute) or Paid.
    public required string State { get; set; }
    public string? Reference { get; set; }
    public DateTime? SentAt { get; set; }
    public DateTime? PaidAt { get; set; }

    // Why the institute sent the last receipt back.
    public string? Rejection { get; set; }
    public bool HasFile { get; set; }
}

public class SendContractReceiptDto
{
    public string Reference { get; set; } = string.Empty;
}

public class PortalUnansweredDto
{
    public required string Question { get; set; }
    public int Count { get; set; }
    public DateTime LastAskedAt { get; set; }
}
