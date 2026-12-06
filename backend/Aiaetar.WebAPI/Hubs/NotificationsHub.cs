using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Services.InAppNotificationService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Hubs;

// The bell's live channel (scope: "جدول إشعارات + SignalR للتحديث اللحظي"). The same JWT the API issues signs the
// connection in - the admin's BFF adds it, so the browser never holds a token - and the token's session is checked
// live by the JwtBearer events the API already configures.
//
// There is no Watch call and no client-chosen group: a connection joins its own person's group, and the server pushes
// to that group only. Who was told is decided when the notification row is written, not by what a browser subscribes
// to, so a permission taken away cannot leave a live subscription delivering someone else's work.
[Authorize]
public class NotificationsHub : Hub
{
    public const string Path = "/api/v1/notifications/hub";

    public static string UserGroup(Guid userId) => $"user:{userId}";

    public override async Task OnConnectedAsync()
    {
        if (Context.User?.GetUserIdOrNull() is { } userId)
            await Groups.AddToGroupAsync(Context.ConnectionId, UserGroup(userId));
        await base.OnConnectedAsync();
    }
}

// The API side of IInAppNotificationPusher: the services layer stays runnable without a web host.
// shortcut: groups live in this process; with more than one API instance, add the Redis backplane (Realtime:Backplane).
public class NotificationsHubPusher(IHubContext<NotificationsHub> hub) : IInAppNotificationPusher
{
    public Task PushAsync(Guid userId, InAppNotificationProfileDto notification, CancellationToken cancellationToken = default) =>
        hub.Clients.Group(NotificationsHub.UserGroup(userId)).SendAsync("notification", notification, cancellationToken);
}
