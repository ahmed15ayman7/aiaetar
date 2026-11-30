namespace Aiaetar.Services.Services.VerificationService.Dtos;

// A row in the reports inbox.
public class VerificationReportProfileDto
{
    public Guid Id { get; set; }
    public required string Name { get; set; }
    public string? Organization { get; set; }
    public string? TriedValue { get; set; }
    public bool HasFile { get; set; }
    public required string Status { get; set; }
    public DateTime CreatedAt { get; set; }
}
