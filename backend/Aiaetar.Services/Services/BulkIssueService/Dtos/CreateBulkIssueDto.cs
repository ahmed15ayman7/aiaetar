namespace Aiaetar.Services.Services.BulkIssueService.Dtos;

// Sent as multipart form fields next to the Excel "file".
public class CreateBulkIssueDto
{
    public Guid CohortId { get; set; }

    // e.g. "TRN"
    public string TemplateCode { get; set; } = string.Empty;

    // The template's own fields, the same for every row: Fields[key]=value.
    public Dictionary<string, string> Fields { get; set; } = [];
}
