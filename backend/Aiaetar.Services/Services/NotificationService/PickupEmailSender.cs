using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.NotificationService;

// Development and demos: each message becomes an .eml file (opens in any mail app) instead of going out.
public sealed class PickupEmailSender(MimeMessageFactory factory, IOptions<EmailSettings> options, ILogger<PickupEmailSender> logger) : IEmailSender
{
    public async Task SendAsync(OutgoingEmail email, CancellationToken cancellationToken = default)
    {
        var directory = Path.GetFullPath(options.Value.PickupDirectory);
        Directory.CreateDirectory(directory);
        var path = Path.Combine(directory, $"{DateTime.UtcNow:yyyyMMdd-HHmmss}-{email.MessageId:N}.eml");

        using var message = factory.Create(email);
        await message.WriteToAsync(path, cancellationToken);
        logger.LogInformation("Email {MessageId} written to {Path}", email.MessageId, path);
    }
}
