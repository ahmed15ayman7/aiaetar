namespace Aiaetar.Services.Services.BadgeService.Dtos;

public class BadgeConditionDto
{
    public int Position { get; set; }
    public string Title { get; set; } = string.Empty;
    public Guid? AttachmentFileId { get; set; }
    public DateTime? CompletedAt { get; set; }
    public bool IsComplete { get; set; }
}
