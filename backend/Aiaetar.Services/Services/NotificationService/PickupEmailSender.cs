using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.NotificationService;

// Development and demos: each message becomes an .eml file (opens in any mail app) instead of going out.
public sealed class PickupEmailSender(MimeMessageFactory factory, IOptions<EmailSettings> options, ILogger<PickupEmailSender> logger) : IEmailSender
{
    // The pickup folder is a debugging aid, not a mailbox: it keeps the newest files and deletes the rest, so a
    // production instance left on Pickup cannot fill the disk with mail nobody is reading.
    private const int MaxFilesKept = 500;

    public async Task SendAsync(OutgoingEmail email, CancellationToken cancellationToken = default)
    {
        var directory = Path.GetFullPath(options.Value.PickupDirectory);
        Directory.CreateDirectory(directory);
        var path = Path.Combine(directory, $"{DateTime.UtcNow:yyyyMMdd-HHmmss}-{email.MessageId:N}.eml");

        using var message = factory.Create(email);
        await message.WriteToAsync(path, cancellationToken);
        logger.LogInformation("Email {MessageId} written to {Path}", email.MessageId, path);
        Prune(directory);
    }

    // Best effort: a file that cannot be deleted must not fail a send that already succeeded.
    private void Prune(string directory)
    {
        try
        {
            var files = new DirectoryInfo(directory).EnumerateFiles("*.eml")
                .OrderByDescending(f => f.LastWriteTimeUtc)
                .Skip(MaxFilesKept);
            foreach (var file in files)
                file.Delete();
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            logger.LogWarning(ex, "Could not prune the pickup directory {Directory}.", directory);
        }
    }
}
