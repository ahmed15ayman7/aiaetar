namespace Aiaetar.Services.Services.AssessmentService.Dtos;

public class MeasurementDto
{
    public Guid AssessmentId { get; set; }
    public string AssessmentNumber { get; set; } = string.Empty;
    public string FacilityName { get; set; } = string.Empty;
    public string Number { get; set; } = string.Empty;
    public int Revision { get; set; }

    // Quality control's signature. Null while the measurement is open.
    public DateTime? ClosedAt { get; set; }
    public string? ClosedBy { get; set; }

    public required MeasurementScoreDto Score { get; set; }
    public required IReadOnlyList<string> GateNames { get; set; }

    // Owner, operator, facilities management, then the questions all three share.
    public required IReadOnlyList<MeasurementPartyDto> Parties { get; set; }
}

public class MeasurementScoreDto
{
    public int Total { get; set; }
    public int Met { get; set; }
    public int Partial { get; set; }
    public int Unmet { get; set; }
    public int NotApplicable { get; set; }
    public int Unanswered { get; set; }
    public int CriticalOpen { get; set; }

    // Open "high" questions nobody is responsible for by a date.
    public int HighWithoutPlan { get; set; }

    // Incomplete, NotAllowed, PlanMissing, Conditional or Allowed.
    public string Verdict { get; set; } = string.Empty;

    // The seven gates in order: NotStarted, InProgress, Passed or Blocked.
    public required IReadOnlyList<string> Gates { get; set; }
    public required IReadOnlyList<PartyScoreDto> Parties { get; set; }
}

public class PartyScoreDto
{
    public int Total { get; set; }
    public int Critical { get; set; }
    public int Answered { get; set; }
    public int Met { get; set; }
    public int CriticalOpen { get; set; }
    public int Percent { get; set; }

    // Pending, NoGo or Go.
    public string Decision { get; set; } = string.Empty;
}

public class MeasurementPartyDto
{
    // Owner, Operator, Facilities or All.
    public string Party { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;

    // The company named on the assessment, when there is one.
    public string? Company { get; set; }

    public Guid? SignedCopyFileId { get; set; }
    public required IReadOnlyList<MeasurementQuestionDto> Questions { get; set; }
}

public class MeasurementQuestionDto
{
    public int Position { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Text { get; set; } = string.Empty;
    public string RequiredEvidence { get; set; } = string.Empty;

    // 1 to 7.
    public int Gate { get; set; }

    // Critical, High or Normal.
    public string Priority { get; set; } = string.Empty;

    public string? EvidenceReference { get; set; }
    public Guid? EvidenceFileId { get; set; }
    public string? Result { get; set; }
    public string? Note { get; set; }
    public string? Responsible { get; set; }
    public DateOnly? DueOn { get; set; }
}

// Only the questions that changed. Each one replaces its whole answer.
public class AnswerQuestionsDto
{
    public required List<AnswerQuestionDto> Answers { get; set; }
}

public class AnswerQuestionDto
{
    public int Position { get; set; }
    public string? EvidenceReference { get; set; }

    // Upload the evidence with POST /assessments/files first.
    public Guid? EvidenceFileId { get; set; }

    // Met, Partial, Unmet or NotApplicable. Met needs a reference or a file.
    public string? Result { get; set; }
    public string? Note { get; set; }
    public string? Responsible { get; set; }
    public DateOnly? DueOn { get; set; }
}

public class SignedCopyDto
{
    // Owner, Operator or Facilities.
    public required string Party { get; set; }

    // The scan, uploaded with POST /assessments/files.
    public Guid FileId { get; set; }
}
