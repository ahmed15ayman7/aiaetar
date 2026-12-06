using System.Text.Json;

using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.IdentitySpecifications;
using Aiaetar.Repository.Specifications.NotificationSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.InAppNotificationService.Dtos;
using Aiaetar.Services.Services.PermissionService;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.InAppNotificationService;

public class InAppNotificationService(
    IUnitOfWork unitOfWork,
    IInAppNotificationPusher pusher,
    IOptions<InAppNotificationSettings> settings,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<InAppNotificationService> logger) : IInAppNotificationService
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    // What this request queued, so PublishAsync pushes exactly that once the caller has saved.
    private readonly List<(Guid UserId, InAppNotification Notification)> _queued = [];

    private InAppNotificationSettings Settings => settings.Value;
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    // A notification is a courtesy, never a precondition: nothing it does may fail the certificate, the payment, the
    // return or the submission that raised it. The rows go into the caller's own SaveChanges, so this whole body is
    // guarded, not only the push in PublishAsync - a long payload, a permission lookup or a dedupe read that throws
    // here would otherwise take the business write down with it.
    public async Task QueueAsync(InAppNotificationRequest request, CancellationToken cancellationToken = default)
    {
        try
        {
            var recipients = await ResolveAsync(request.Audience, cancellationToken);
            if (recipients.Count == 0)
                return;

            // "Already told them?": a retried action looks here first and adds nothing.
            var already = (await unitOfWork.Repository<InAppNotification, Guid>()
                    .ListAllWithSpecAsync(InAppNotificationWithSpecs.ByDedupeKey(request.DedupeKey, recipients)))
                .Select(x => x.UserId)
                .ToHashSet();

            var payload = request.Payload is { Count: > 0 } values ? JsonSerializer.Serialize(values, Json) : null;
            var now = Now;
            foreach (var userId in recipients.Where(x => !already.Contains(x)))
            {
                var notification = new InAppNotification
                {
                    UserId = userId,
                    Type = request.Type,
                    PayloadJson = payload,
                    DedupeKey = request.DedupeKey,
                    RelatedId = request.RelatedId,
                    CreatedAt = now,
                };
                await unitOfWork.Repository<InAppNotification, Guid>().AddAsync(notification);
                _queued.Add((userId, notification));
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Could not queue a {Type} notification; the action that raised it goes ahead", request.Type);
        }
    }

    public async Task PublishAsync(CancellationToken cancellationToken = default)
    {
        if (_queued.Count == 0)
            return;

        var queued = _queued.ToList();
        _queued.Clear();
        foreach (var (userId, notification) in queued)
        {
            try
            {
                await pusher.PushAsync(userId, ToProfile(notification), cancellationToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                // The row is saved: the bell shows it on the next page load. A push must never fail the request that
                // issued the certificate, confirmed the payment or took the submission (scope).
                logger.LogWarning(ex, "Could not push notification {NotificationId} to user {UserId}", notification.Id, userId);
            }
        }
    }

    public async Task<ServiceResult<PaginatedResultDto<InAppNotificationProfileDto>>> ListAsync(
        Guid userId, bool unreadOnly, PaginationSpecification paging, CancellationToken cancellationToken = default)
    {
        var repository = unitOfWork.Repository<InAppNotification, Guid>();
        var rows = await repository.ListAllWithSpecAsync(new InAppNotificationWithSpecs(userId, unreadOnly, paging));
        var total = await repository.CountWithSpecAsync(new InAppNotificationWithSpecs(userId, unreadOnly));
        return ServiceResult<PaginatedResultDto<InAppNotificationProfileDto>>.Ok(
            new PaginatedResultDto<InAppNotificationProfileDto>(rows.Select(ToProfile).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<int>> UnreadCountAsync(Guid userId, CancellationToken cancellationToken = default) =>
        ServiceResult<int>.Ok(await unitOfWork.Repository<InAppNotification, Guid>()
            .CountWithSpecAsync(new InAppNotificationWithSpecs(userId, unreadOnly: true)));

    public async Task<ServiceResult> MarkReadAsync(Guid userId, Guid id, CancellationToken cancellationToken = default)
    {
        var notification = await unitOfWork.Repository<InAppNotification, Guid>()
            .GetByIdWithSpecAsync(new InAppNotificationWithSpecs(userId, id));
        if (notification is null)
            return ServiceResult.NotFound(localizer["Notifications.InAppNotFound"], "Notifications.InAppNotFound");

        if (notification.ReadAt is null)
        {
            notification.ReadAt = Now;
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }

        return ServiceResult.Ok();
    }

    public async Task<ServiceResult> MarkAllReadAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        await unitOfWork.MarkInAppNotificationsReadAsync(userId, Now, cancellationToken);
        return ServiceResult.Ok();
    }

    public async Task<int> PruneAsync(CancellationToken cancellationToken = default)
    {
        var now = Now;
        var removed = await unitOfWork.DeleteInAppNotificationsAsync(
            now.AddDays(-Settings.ReadRetentionDays), now.AddDays(-Settings.UnreadRetentionDays), cancellationToken);
        if (removed > 0)
            logger.LogInformation("Removed {Count} in-app notifications past their retention", removed);
        return removed;
    }

    // The people holding a permission right now, resolved once from the database (the cache in PermissionService is
    // per user, and this needs the reverse direction). One query, then filtered in memory (rule 11).
    private async Task<IReadOnlyList<Guid>> ResolveAsync(InAppNotificationAudience audience, CancellationToken cancellationToken)
    {
        if (audience.UserId is { } one)
            return one == audience.Except ? [] : [one];

        var code = audience.PermissionCode!;
        var users = await unitOfWork.Repository<User, Guid>().ListAllWithSpecAsync(UserWithSpecs.ActiveWithAccess());
        return users
            .Where(user => user.Id != audience.Except && PermissionCalculator.Compute(user).Contains(code))
            .Select(user => user.Id)
            .ToList();
    }

    private static InAppNotificationProfileDto ToProfile(InAppNotification notification) => new()
    {
        Id = notification.Id,
        Type = notification.Type,
        Payload = string.IsNullOrWhiteSpace(notification.PayloadJson)
            ? new Dictionary<string, string>()
            : JsonSerializer.Deserialize<Dictionary<string, string>>(notification.PayloadJson, Json) ?? [],
        RelatedId = notification.RelatedId,
        IsRead = notification.ReadAt is not null,
        CreatedAt = notification.CreatedAt,
    };
}
