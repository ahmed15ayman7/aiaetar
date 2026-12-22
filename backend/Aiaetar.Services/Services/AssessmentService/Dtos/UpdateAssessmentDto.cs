namespace Aiaetar.Services.Services.AssessmentService.Dtos;

// Everything but the items' answers. A field left out keeps its value; an empty text clears it.
public class UpdateAssessmentDto
{
    public string? Type { get; set; }
    public string? Stage { get; set; }
    public DateOnly? AuditDate { get; set; }
    public string? LeadAuditor { get; set; }
    public int? Revision { get; set; }
    public string? Owner { get; set; }
    public string? Operator { get; set; }
    public string? FacilitiesManager { get; set; }
    public string? Conclusion { get; set; }

    // Codes of the standards that apply.
    public List<string>? Standards { get; set; }

    // Area code → why it doesn't apply.
    public Dictionary<string, string>? ExcludedAreas { get; set; }

    public List<UpdatePlanRowDto>? Plan { get; set; }
}

public class UpdatePlanRowDto
{
    public int Position { get; set; }
    public string? Responsible { get; set; }
    public DateOnly? DueOn { get; set; }
}
