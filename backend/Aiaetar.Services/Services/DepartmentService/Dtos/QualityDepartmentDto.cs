using Aiaetar.Services.Services.AssessmentService.Dtos;

namespace Aiaetar.Services.Services.DepartmentService.Dtos;

public class QualityDepartmentDto
{
    // Facilities holding at least one badge in force.
    public int QualifiedFacilities { get; set; }
    public int ActiveBadges { get; set; }
    public int BadgesExpiringSoon { get; set; }

    // Audited this year, and per month (index 0 is January).
    public int AssessmentsThisYear { get; set; }
    public required int[] AssessmentsByMonth { get; set; }
    public int OpenAssessments { get; set; }

    // Major and Minor only; observations and opportunities are not nonconformities.
    public int OpenNonconformities { get; set; }
    public int OpenMajor { get; set; }

    // Open findings by class: Major, Minor, Observation, Opportunity.
    public required IReadOnlyDictionary<string, int> OpenByClass { get; set; }

    // The last six months, oldest first.
    public required IReadOnlyList<FindingMonthDto> FindingsByMonth { get; set; }

    // The latest assessments, newest first.
    public required IReadOnlyList<AssessmentProfileDto> Latest { get; set; }

    // The answers in those assessments, by group.
    public required IReadOnlyList<GroupResultDto> Groups { get; set; }

    public required IReadOnlyList<UpcomingDto> Upcoming { get; set; }
}

public class FindingMonthDto
{
    // "2026-12".
    public string Month { get; set; } = string.Empty;
    public int Opened { get; set; }
    public int Closed { get; set; }
}

public class GroupResultDto
{
    public string Name { get; set; } = string.Empty;
    public int Met { get; set; }
    public int Partial { get; set; }
    public int Unmet { get; set; }
}

public class UpcomingDto
{
    // RegisterUpdate, FieldVisit, ReadinessMeeting, AnnualReview, FindingDue, BadgeExpiry, CohortStart or CohortEnd.
    public string Kind { get; set; } = string.Empty;
    public DateOnly On { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Reference { get; set; }

    // The record to open: an assessment, a finding, a badge or a cohort, by the kind.
    public Guid RecordId { get; set; }
}
