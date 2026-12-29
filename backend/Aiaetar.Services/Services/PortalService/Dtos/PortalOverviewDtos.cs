using Aiaetar.Services.Services.AssessmentService.Dtos;

namespace Aiaetar.Services.Services.PortalService.Dtos;

// The home page: where the facility stands, what waits for it, and what is coming.
public class PortalHomeDto
{
    // The latest approved assessment; null before the first one.
    public PortalAssessmentDto? Assessment { get; set; }

    // Approved assessments, oldest first.
    public required IReadOnlyList<PortalTrendPointDto> Trend { get; set; }

    public int OpenFindings { get; set; }
    public int OverdueFindings { get; set; }
    public required IReadOnlyList<PortalMonthDto> FindingMonths { get; set; }

    // Badges and certificates with an end date.
    public required IReadOnlyList<PortalValidityDto> Validity { get; set; }
    public required IReadOnlyList<PortalVisitDto> Visits { get; set; }

    // Findings to fix, badges to renew and transfers to send, nearest date first. Only what this role can act on.
    public required IReadOnlyList<PortalTaskDto> Tasks { get; set; }

    // Null for a role that doesn't see money or requests.
    public decimal? AmountDue { get; set; }
    public int? OpenRequests { get; set; }
    public int Trainees { get; set; }
    public int TraineesCompleted { get; set; }
}

public class PortalAssessmentDto
{
    public required string Number { get; set; }
    public DateOnly AuditDate { get; set; }
    public required string LeadAuditor { get; set; }

    // Met items out of the ones that apply.
    public int Percent { get; set; }
    public required AssessmentScoreDto Score { get; set; }
    public required IReadOnlyList<string> GateNames { get; set; }
}

public class PortalTrendPointDto
{
    public required string Number { get; set; }
    public DateOnly Date { get; set; }
    public int Percent { get; set; }
    public required string Verdict { get; set; }
}

public class PortalMonthDto
{
    // "2026-12", in Cairo time.
    public required string Month { get; set; }
    public int Opened { get; set; }
    public int Closed { get; set; }
}

public class PortalValidityDto
{
    // Badge or Certificate.
    public required string Kind { get; set; }
    public required string Title { get; set; }
    public string? Number { get; set; }
    public DateTime From { get; set; }
    public DateTime Until { get; set; }
}

public class PortalVisitDto
{
    public required string Kind { get; set; }
    public DateOnly DueOn { get; set; }
    public string? Note { get; set; }
}

public class PortalTaskDto
{
    // Finding, Badge or Payment.
    public required string Kind { get; set; }
    public Guid Id { get; set; }
    public required string Title { get; set; }
    public string? Number { get; set; }
    public DateOnly? DueOn { get; set; }
}

public class PortalReadinessDto
{
    public PortalAssessmentDto? Assessment { get; set; }
    public required IReadOnlyList<PortalTrendPointDto> Trend { get; set; }
    public required IReadOnlyList<PortalGroupDto> Groups { get; set; }

    // Items the assessment found partly met or not met, critical ones first.
    public required IReadOnlyList<PortalMissingItemDto> Missing { get; set; }
    public required IReadOnlyList<AssessmentPlanRowDto> Plan { get; set; }
    public string? Conclusion { get; set; }

    // The measurement questionnaire that follows the assessment; null until it is opened.
    public int? MeasurementAnswered { get; set; }
    public int? MeasurementTotal { get; set; }
}

public class PortalGroupDto
{
    public required string Name { get; set; }

    // Null when nothing in the group applies.
    public int? Percent { get; set; }
    public int? PreviousPercent { get; set; }
}

public class PortalMissingItemDto
{
    public int Position { get; set; }
    public required string Text { get; set; }
    public required string Party { get; set; }
    public bool Critical { get; set; }
    public required string Result { get; set; }
    public string? Note { get; set; }
}

public class PortalFacilityDto
{
    public required string Name { get; set; }
    public string? Holding { get; set; }
    public string? CommercialRegister { get; set; }
    public string? Activity { get; set; }
    public string? Sites { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? ContractNumber { get; set; }
    public DateOnly? ContractStartsOn { get; set; }
    public DateOnly? ContractEndsOn { get; set; }
}

public class UpdatePortalContactsDto
{
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
}

public class PortalActivityDto
{
    public Guid Id { get; set; }
    public required string Name { get; set; }
    public required string Role { get; set; }
    public required string Type { get; set; }
    public string? Subject { get; set; }
    public DateTime At { get; set; }
}
