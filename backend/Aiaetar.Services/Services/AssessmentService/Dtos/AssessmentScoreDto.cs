namespace Aiaetar.Services.Services.AssessmentService.Dtos;

public class AssessmentScoreDto
{
    public int Total { get; set; }
    public int Met { get; set; }
    public int Partial { get; set; }
    public int Unmet { get; set; }
    public int NotApplicable { get; set; }
    public int Unreviewed { get; set; }
    public int CriticalOpen { get; set; }

    // Incomplete, NotReady, Conditional or Ready.
    public string Verdict { get; set; } = string.Empty;

    // The seven gates in order: NotStarted, InProgress, Passed or Blocked.
    public required IReadOnlyList<string> Gates { get; set; }
}
