namespace Aiaetar.Services.Services.NotificationService;

// Hands one finished message to the mail server (or the pickup folder). Throws if it wasn't accepted.
public interface IEmailSender
{
    Task SendAsync(OutgoingEmail email, CancellationToken cancellationToken = default);
}

public sealed record OutgoingEmail(
    Guid MessageId,
    string TemplateKey,
    string ToAddress,
    string? ToName,
    string Subject,
    string Html,
    string Text,
    EmailAttachment? Attachment,
    string? UnsubscribeUrl);

public sealed record EmailAttachment(string FileName, string ContentType, byte[] Content);
