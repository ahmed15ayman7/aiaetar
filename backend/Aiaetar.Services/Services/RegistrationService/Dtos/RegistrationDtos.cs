namespace Aiaetar.Services.Services.RegistrationService.Dtos;

public class RegistrationCountsDto
{
    public int New { get; set; }
    public int Contacted { get; set; }
    public int Accepted { get; set; }
    public int Declined { get; set; }
}

// One card on the "all diplomas" screen.
public class RegistrationPageProfileDto
{
    public Guid ProgramId { get; set; }
    public string ProgramTitle { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public bool IsOpen { get; set; }
    public RegistrationCountsDto Counts { get; set; } = new();
}

// The page's settings. Exists is false for a program that never had a page: the rest is then what the form starts from.
public class RegistrationPageDetailsDto
{
    public Guid ProgramId { get; set; }
    public string ProgramTitle { get; set; } = string.Empty;
    public bool Exists { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public bool IsOpen { get; set; }
    public string? FeeTextAr { get; set; }
    public string? FeeText { get; set; }
    public string? ReceivesAr { get; set; }
    public string? Receives { get; set; }
    public List<RegistrationQuestionDto> Questions { get; set; } = [];
    public RegistrationCountsDto Counts { get; set; } = new();
}

public class RegistrationQuestionDto
{
    // Null for a new question.
    public Guid? Id { get; set; }
    public string LabelAr { get; set; } = string.Empty;
    public string? Label { get; set; }
    public string Type { get; set; } = string.Empty;
    public bool Required { get; set; }
    public List<string> Options { get; set; } = [];
}

public class UpdateRegistrationPageDto
{
    public string Slug { get; set; } = string.Empty;
    public bool IsOpen { get; set; }
    public string? FeeTextAr { get; set; }
    public string? FeeText { get; set; }
    public string? ReceivesAr { get; set; }
    public string? Receives { get; set; }
    public List<RegistrationQuestionDto> Questions { get; set; } = [];
}

public class RegistrationQueryDto
{
    // Anything that is not a status is ignored rather than refused.
    public string? Status { get; set; }
    public string? Search { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}

public class RegistrationAnswerDto
{
    public Guid QuestionId { get; set; }
    public string Question { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
}

public class RegistrationProfileDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public List<RegistrationAnswerDto> Answers { get; set; } = [];
}

public class RegistrationDetailsDto : RegistrationProfileDto
{
    public Guid ProgramId { get; set; }
    public string ProgramTitle { get; set; } = string.Empty;
}

public class UpdateRegistrationStatusDto
{
    public string Status { get; set; } = string.Empty;
}

// The requests with the filters on screen; exporting asks for a fresh 2FA code (scope: step-up).
public class ExportRegistrationsDto
{
    public string? Status { get; set; }
    public string? Search { get; set; }
    public string TwoFactorCode { get; set; } = string.Empty;
}
