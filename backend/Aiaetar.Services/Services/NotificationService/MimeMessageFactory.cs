using Microsoft.Extensions.Options;
using MimeKit;

using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.NotificationService;

// The one place a message becomes MIME: HTML and text alternatives, the seal inline, the attachment, and the
// headers mail providers expect (Reply-To, List-Unsubscribe with one-click per RFC 8058).
public sealed class MimeMessageFactory(IOptions<EmailSettings> options)
{
    public MimeMessage Create(OutgoingEmail email)
    {
        var settings = options.Value;
        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(settings.FromName, settings.FromAddress));
        message.To.Add(new MailboxAddress(email.ToName ?? string.Empty, email.ToAddress));
        if (!string.IsNullOrWhiteSpace(settings.ReplyTo))
            message.ReplyTo.Add(MailboxAddress.Parse(settings.ReplyTo));
        message.Subject = email.Subject;
        message.MessageId = $"{email.MessageId:N}@{settings.FromAddress.Split('@')[^1]}";

        if (email.UnsubscribeUrl is not null)
        {
            message.Headers.Add("List-Unsubscribe", $"<{email.UnsubscribeUrl}>");
            message.Headers.Add("List-Unsubscribe-Post", "List-Unsubscribe=One-Click");
        }

        var builder = new BodyBuilder { HtmlBody = email.Html, TextBody = email.Text };
        var logo = builder.LinkedResources.Add("seal.png", CertificateAssets.SealPng.Value, ContentType.Parse("image/png"));
        logo.ContentId = EmailRenderer.LogoContentId;
        if (email.Attachment is { } attachment)
            builder.Attachments.Add(attachment.FileName, attachment.Content, ContentType.Parse(attachment.ContentType));

        message.Body = builder.ToMessageBody();
        return message;
    }
}
