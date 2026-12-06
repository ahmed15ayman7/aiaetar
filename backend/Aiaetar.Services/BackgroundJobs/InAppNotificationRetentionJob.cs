using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

using Aiaetar.Services.Services.InAppNotificationService;

namespace Aiaetar.Services.BackgroundJobs;

// Retention for the bell (Notifications:InApp:ReadRetentionDays / UnreadRetentionDays). Runs every six hours; deleting
// rows that are already past their window is idempotent, so running often - or on several instances - is safe.
public class InAppNotificationRetentionJob(IServiceScopeFactory scopeFactory, ILogger<InAppNotificationRetentionJob> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(6);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval);
        while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                await using var scope = scopeFactory.CreateAsyncScope();
                await scope.ServiceProvider.GetRequiredService<IInAppNotificationService>().PruneAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "{Job} cycle failed", nameof(InAppNotificationRetentionJob));
            }
        }
    }
}
