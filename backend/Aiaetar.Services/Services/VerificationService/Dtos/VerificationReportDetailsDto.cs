namespace Aiaetar.Services.Services.VerificationService.Dtos;

public class VerificationReportDetailsDto
{
    public Guid Id { get; set; }
    public required string Name { get; set; }
    public string? Organization { get; set; }
    public required string Email { get; set; }
    public required string Note { get; set; }
    public string? TriedValue { get; set; }

    // Download with GET /files/{fileId} (quality.view).
    public Guid? FileId { get; set; }
    public required string Status { get; set; }
    public Guid? ReviewedById { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewNote { get; set; }
    public DateTime CreatedAt { get; set; }
}
