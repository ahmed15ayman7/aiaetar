using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.InAppNotificationService.Dtos;

namespace Aiaetar.Services.Services.InAppNotificationService;

// In-app notifications: the bell. Like the email outbox, nothing here saves - QueueAsync adds rows to the caller's
// change tracker, so a notification exists only if the change that caused it was saved. PublishAsync then pushes what
// this request queued; a push that fails leaves the row for the next page load and never fails the request.
public interface IInAppNotificationService
{
    Task QueueAsync(InAppNotificationRequest request, CancellationToken cancellationToken = default);

    // Call after the caller's own SaveChangesAsync (only then are the rows real).
    Task PublishAsync(CancellationToken cancellationToken = default);

    // The bell, for the signed-in person only.
    Task<ServiceResult<PaginatedResultDto<InAppNotificationProfileDto>>> ListAsync(
        Guid userId, bool unreadOnly, PaginationSpecification paging, CancellationToken cancellationToken = default);

    Task<ServiceResult<int>> UnreadCountAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<ServiceResult> MarkReadAsync(Guid userId, Guid id, CancellationToken cancellationToken = default);
    Task<ServiceResult> MarkAllReadAsync(Guid userId, CancellationToken cancellationToken = default);

    // Retention (daily job): read rows after ReadRetentionDays, unread ones after UnreadRetentionDays.
    Task<int> PruneAsync(CancellationToken cancellationToken = default);
}
