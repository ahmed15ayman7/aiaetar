namespace Aiaetar.Services.Services.BulkIssueService.Dtos;

public class BulkIssueJobDetailsDto : BulkIssueJobProfileDto
{
    // Rows that will be issued once confirmed (Ready + Warning), and rows that won't.
    public int IssuableRows { get; set; }
    public int InvalidRows { get; set; }

    public Dictionary<string, string> Fields { get; set; } = [];
    public List<BulkIssueRowDto> Rows { get; set; } = [];
}
