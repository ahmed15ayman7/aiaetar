namespace Aiaetar.Services.Services.NotificationService.Dtos;

// A row in the send log. No body: it holds private links, and it's cleared once sent anyway.
public class EmailMessageDto
{
    public Guid Id { get; set; }
    public required string TemplateKey { get; set; }
    public required string To { get; set; }
    public string? ToName { get; set; }
    public required string Subject { get; set; }
    public required string Status { get; set; }
    public required string Priority { get; set; }
    public int Attempts { get; set; }
    public DateTime NextAttemptAt { get; set; }
    public string? LastError { get; set; }

    // A short code for the same failure (StorageUnavailable, CredentialsRejected, MailServerUnreachable, NotAccepted),
    // so the screen can say what to do instead of showing an exception to an admin.
    public string? FailureReason { get; set; }
    public DateTime? SentAt { get; set; }
    public bool HasAttachment { get; set; }
    public Guid? PersonId { get; set; }
    public Guid? UserId { get; set; }
    public DateTime CreatedAt { get; set; }
}
