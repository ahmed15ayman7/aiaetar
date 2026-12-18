namespace Aiaetar.Services.Services.GroupIssueService.Dtos;

// One certificate each for several people at once, from the issue screen (not an Excel file).
public class GroupIssueDto
{
    // e.g. "TRN"
    public string TemplateCode { get; set; } = string.Empty;
    public List<Guid> PersonIds { get; set; } = [];

    // Program-based templates only: an existing program, or a course typed by hand. A typed course matching a
    // program's English or Arabic title uses that program; otherwise it is created as a draft program.
    public Guid? ProgramId { get; set; }
    public string? CourseTitle { get; set; }

    // The template's own fields, the same for everyone in the group.
    public Dictionary<string, string> Fields { get; set; } = [];

    public bool EligibilityConfirmed { get; set; }

    // True sends each draft for approval straight away.
    public bool Submit { get; set; }
}
