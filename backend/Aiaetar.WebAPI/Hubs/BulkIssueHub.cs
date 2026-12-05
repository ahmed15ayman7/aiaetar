using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.Services.Services.BulkIssueService.Dtos;

namespace Aiaetar.WebAPI.Hubs;

// Live progress of a bulk issue (scope: "شريط تقدّم لحظي بـ SignalR"). A client calls Watch(jobId) and then receives
// "progress" with the upload's counters after every row. Mapped under /api/v1 so the admin reaches it through its BFF.
[Authorize(Policy = Permissions.CertificatesDraft)]
public class BulkIssueHub : Hub
{
    public const string Path = "/api/v1/certificates/bulk-issues/hub";

    public static string Group(Guid jobId) => $"bulk-issue:{jobId}";

    // Uploads are institute records shared by everyone who prepares drafts (no owner), so any of them may watch.
    public Task Watch(Guid jobId) => Groups.AddToGroupAsync(Context.ConnectionId, Group(jobId));
}

// shortcut: groups live in this process; with more than one API instance, add the Redis backplane (scope: R2).
public class BulkIssueHubProgress(IHubContext<BulkIssueHub> hub) : IBulkIssueProgress
{
    public Task ReportAsync(BulkIssueJobProfileDto progress, CancellationToken cancellationToken = default) =>
        hub.Clients.Group(BulkIssueHub.Group(progress.Id)).SendAsync("progress", progress, cancellationToken);
}
