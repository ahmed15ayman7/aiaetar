using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.NotificationSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.NotificationService.Dtos;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.NotificationService;

public class EmailOutboxService(
    IUnitOfWork unitOfWork,
    IEmailSender sender,
    IFileService fileService,
    IInAppNotificationService inApp,
    IOptions<EmailSettings> options,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<EmailOutboxService> logger) : IEmailOutboxService
{
    // Scope: 5 tries with growing gaps. The delay after attempt n is Backoff[n - 1].
    public static readonly TimeSpan[] Backoff =
        [TimeSpan.FromMinutes(1), TimeSpan.FromMinutes(5), TimeSpan.FromMinutes(30), TimeSpan.FromHours(2), TimeSpan.FromHours(6)];

    public const int MaxAttempts = 5;

    // How long a claimed message stays invisible to other workers while it is being sent.
    private static readonly TimeSpan Lease = TimeSpan.FromMinutes(10);

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<int> DispatchDueAsync(int batchSize, CancellationToken cancellationToken = default)
    {
        var now = Now;
        var repo = unitOfWork.Repository<EmailMessage, Guid>();
        var sentToday = await repo.CountWithSpecAsync(EmailMessageWithSpecs.SentSince(now.AddHours(-24)));
        var allowance = Math.Min(batchSize, options.Value.DailyLimit - sentToday);
        if (allowance <= 0)
        {
            logger.LogWarning("Daily email limit {Limit} reached; the outbox waits", options.Value.DailyLimit);
            return 0;
        }

        var due = await repo.ListAllWithSpecAsync(EmailMessageWithSpecs.Due(now, allowance));
        var sent = 0;
        foreach (var candidate in due)
        {
            cancellationToken.ThrowIfCancellationRequested();
            if (!await unitOfWork.TryClaimEmailAsync(candidate.Id, candidate.Attempts, Now.Add(Lease), Now, cancellationToken))
                continue; // another instance has it

            if (await SendOneAsync(candidate.Id, cancellationToken))
                sent++;
        }

        return sent;
    }

    public async Task<ServiceResult<PaginatedResultDto<EmailMessageDto>>> GetLogAsync(EmailMessageQueryDto query)
    {
        var filter = new EmailMessageFilter(
            query.Status is null ? null : Enum.Parse<EmailStatus>(query.Status, ignoreCase: true),
            query.TemplateKey, query.PersonId, query.UserId,
            query.From?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
            query.To?.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc));
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var repo = unitOfWork.Repository<EmailMessage, Guid>();
        var items = await repo.ListAllWithSpecAsync(new EmailMessageWithSpecs(filter, paging));
        var total = await repo.CountWithSpecAsync(new EmailMessageWithSpecs(filter));
        return ServiceResult<PaginatedResultDto<EmailMessageDto>>.Ok(new PaginatedResultDto<EmailMessageDto>(
            items.Select(ToDto).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<EmailMessageDto>> RetryAsync(Guid callerId, Guid id)
    {
        var message = await unitOfWork.Repository<EmailMessage, Guid>().GetByIdAsync(id);
        if (message is null)
            return ServiceResult<EmailMessageDto>.NotFound(localizer["Notifications.EmailNotFound"], "Notifications.EmailNotFound");
        if (message.Status != EmailStatus.Failed)
            return ServiceResult<EmailMessageDto>.Conflict(localizer["Notifications.EmailNotFailed"], "Notifications.EmailNotFailed");

        // One conditional update, not read-then-write: a second click (or a second admin) finds it no longer failed.
        if (!await unitOfWork.TryRequeueFailedEmailAsync(id, Now))
            return ServiceResult<EmailMessageDto>.Conflict(localizer["Notifications.EmailNotFailed"], "Notifications.EmailNotFailed");

        unitOfWork.ClearTracking();
        var requeued = await unitOfWork.Repository<EmailMessage, Guid>().GetByIdAsync(id) ?? message;
        logger.LogInformation("User {CallerId} queued email {MessageId} again", callerId, id);
        return ServiceResult<EmailMessageDto>.Ok(ToDto(requeued), localizer["Notifications.EmailQueued"]);
    }

    private async Task<bool> SendOneAsync(Guid id, CancellationToken cancellationToken)
    {
        var message = await unitOfWork.Repository<EmailMessage, Guid>().GetByIdAsync(id);
        if (message is null)
            return false;

        try
        {
            var attachment = await LoadAttachmentAsync(message, cancellationToken);
            await sender.SendAsync(new OutgoingEmail(message.Id, message.TemplateKey, message.ToAddress, message.ToName, message.Subject,
                message.HtmlBody ?? string.Empty, message.TextBody ?? string.Empty, attachment, message.UnsubscribeUrl), cancellationToken);

            message.Status = EmailStatus.Sent;
            message.SentAt = Now;
            message.LastError = null;
            message.HtmlBody = null; // the private links in it have done their job
            message.TextBody = null;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // An unreachable or refusing mail server is expected now and then: retried later, never thrown into the job.
            logger.LogWarning(ex, "Email {MessageId} ({TemplateKey}) failed, attempt {Attempt}", message.Id, message.TemplateKey, message.Attempts);
            message.LastError = ex.Message.Length > 500 ? ex.Message[..500] : ex.Message;
            if (message.Attempts >= MaxAttempts)
            {
                message.Status = EmailStatus.Failed;
                logger.LogError("Email {MessageId} ({TemplateKey}) gave up after {Attempts} attempts", message.Id, message.TemplateKey, message.Attempts);
                // Nobody was told before: a message that gives up means the mail server needs attention.
                await inApp.QueueAsync(InAppNotificationEvents.EmailGaveUp(message), cancellationToken);
            }
            else
            {
                message.NextAttemptAt = Now.Add(Backoff[Math.Clamp(message.Attempts - 1, 0, Backoff.Length - 1)]);
            }
        }

        message.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await inApp.PublishAsync(cancellationToken);
        return message.Status == EmailStatus.Sent;
    }

    private async Task<EmailAttachment?> LoadAttachmentAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        if (message.AttachmentFileId is not { } fileId)
            return null;

        var download = await fileService.OpenTrustedAsync(fileId)
            ?? throw new InvalidOperationException($"Attachment {fileId} is missing from storage.");
        await using var content = download.Content;
        using var memory = new MemoryStream();
        await content.CopyToAsync(memory, cancellationToken);
        return new EmailAttachment(message.AttachmentName ?? download.FileName, download.ContentType, memory.ToArray());
    }

    // What went wrong, in the terms an admin can act on; the raw exception stays in LastError beside it.
    private static string? FailureReasonOf(string? error)
    {
        if (string.IsNullOrWhiteSpace(error))
            return null;
        if (error.Contains("path", StringComparison.OrdinalIgnoreCase) || error.Contains("denied", StringComparison.OrdinalIgnoreCase))
            return "StorageUnavailable";
        if (error.Contains("authenticat", StringComparison.OrdinalIgnoreCase) || error.Contains("535", StringComparison.Ordinal))
            return "CredentialsRejected";
        if (error.Contains("connect", StringComparison.OrdinalIgnoreCase) || error.Contains("host", StringComparison.OrdinalIgnoreCase)
            || error.Contains("timed out", StringComparison.OrdinalIgnoreCase) || error.Contains("socket", StringComparison.OrdinalIgnoreCase)
            || error.Contains("refused", StringComparison.OrdinalIgnoreCase))
            return "MailServerUnreachable";
        return "NotAccepted";
    }

    private static EmailMessageDto ToDto(EmailMessage m) => new()
    {
        Id = m.Id,
        TemplateKey = m.TemplateKey,
        To = m.ToAddress,
        ToName = m.ToName,
        Subject = m.Subject,
        Status = m.Status.ToString(),
        Priority = m.Priority.ToString(),
        Attempts = m.Attempts,
        NextAttemptAt = m.NextAttemptAt,
        LastError = m.LastError,
        FailureReason = FailureReasonOf(m.LastError),
        SentAt = m.SentAt,
        HasAttachment = m.AttachmentFileId is not null,
        PersonId = m.PersonId,
        UserId = m.UserId,
        CreatedAt = m.CreatedAt,
    };
}
