namespace Aiaetar.Services.Services.BulkIssueService.Dtos;

public class BulkIssueJobProfileDto
{
    public Guid Id { get; set; }
    public Guid CohortId { get; set; }
    public string CohortCode { get; set; } = string.Empty;
    public string ProgramTitle { get; set; } = string.Empty;
    public string TemplateCode { get; set; } = string.Empty;
    public string TemplateName { get; set; } = string.Empty;

    // Validated (waiting for confirmation), Queued, Running or Completed.
    public string Status { get; set; } = string.Empty;

    public int TotalRows { get; set; }

    public int ProcessedRows { get; set; }
    public int SucceededRows { get; set; }
    public int FailedRows { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime? ConfirmedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
}
