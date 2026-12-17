using Aiaetar.Services.Services.InAppNotificationService.Dtos;

namespace Aiaetar.Services.Services.InAppNotificationService;

// Pushes a notification to one person's open admin tabs. The SignalR side lives in the API, so this layer stays
// runnable without a web host (the same split as IBulkIssueProgress).
public interface IInAppNotificationPusher
{
    Task PushAsync(Guid userId, InAppNotificationProfileDto notification, CancellationToken cancellationToken = default);
}
