namespace Aiaetar.Services.Services.InAppNotificationService.Dtos;

// One row of the bell. The payload holds the values the line shows; the sentence itself comes from the admin app.
public class InAppNotificationProfileDto
{
    public Guid Id { get; set; }
    public string Type { get; set; } = string.Empty;
    public IReadOnlyDictionary<string, string> Payload { get; set; } = new Dictionary<string, string>();
    public Guid? RelatedId { get; set; }
    public bool IsRead { get; set; }
    public DateTime CreatedAt { get; set; }
}
