using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.NotificationService;

// The institute's own mail server. One connection per send keeps it simple; the outbox sends a few hundred a day.
public sealed class SmtpEmailSender(MimeMessageFactory factory, IOptions<EmailSettings> options, ILogger<SmtpEmailSender> logger) : IEmailSender
{
    public async Task SendAsync(OutgoingEmail email, CancellationToken cancellationToken = default)
    {
        var settings = options.Value; // Host is checked at startup when Provider is Smtp
        using var message = factory.Create(email);
        using var client = new SmtpClient { Timeout = 30_000 };

        await client.ConnectAsync(settings.Host!, settings.Port, Enum.Parse<SecureSocketOptions>(settings.Security, ignoreCase: true), cancellationToken);
        if (!string.IsNullOrWhiteSpace(settings.Username))
            await client.AuthenticateAsync(settings.Username, settings.Password ?? string.Empty, cancellationToken);
        await client.SendAsync(new SendRequest(message), cancellationToken);
        await client.DisconnectAsync(quit: true, cancellationToken);
        logger.LogInformation("Email {MessageId} accepted by {Host}", email.MessageId, settings.Host);
    }
}
