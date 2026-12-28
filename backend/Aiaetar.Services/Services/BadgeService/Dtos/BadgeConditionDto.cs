namespace Aiaetar.Services.Services.BadgeService.Dtos;

public class BadgeConditionDto
{
    public int Position { get; set; }
    public string Title { get; set; } = string.Empty;
    public Guid? AttachmentFileId { get; set; }
    // Sent by the facility from its portal, waiting to be accepted.
    public Guid? SubmittedFileId { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public bool IsComplete { get; set; }
}
