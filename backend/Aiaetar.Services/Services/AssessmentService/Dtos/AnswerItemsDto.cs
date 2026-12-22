namespace Aiaetar.Services.Services.AssessmentService.Dtos;

// Only the items that changed. Each one replaces its whole answer; no result puts it back to "not reviewed".
public class AnswerItemsDto
{
    public required List<AnswerItemDto> Items { get; set; }
}

public class AnswerItemDto
{
    public int Position { get; set; }

    // Met, Partial, Unmet or NotApplicable.
    public string? Result { get; set; }
    public string? Note { get; set; }

    // Upload the evidence with POST /assessments/files first.
    public Guid? EvidenceFileId { get; set; }
}
