using Aiaetar.Services.Services.BulkIssueService.Dtos;

namespace Aiaetar.Services.Services.BulkIssueService;

// Pushes a running upload's progress to whoever is watching it (scope: a live progress bar over SignalR). The
// SignalR side lives in the API, so this layer stays runnable without a web host.
public interface IBulkIssueProgress
{
    Task ReportAsync(BulkIssueJobProfileDto progress, CancellationToken cancellationToken = default);
}
