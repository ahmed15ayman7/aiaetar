using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

using Aiaetar.Services.Services.BulkIssueService;

namespace Aiaetar.Services.BackgroundJobs;

// Runs confirmed bulk-issue uploads. Confirming only queues the upload, so a 500-row sheet never holds a request open.
public class BulkIssueProcessingJob(IServiceScopeFactory scopeFactory, ILogger<BulkIssueProcessingJob> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(5);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval);
        while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                foreach (var test in new[] { false, true })
                {
                    await using var scope = scopeFactory.CreateAsyncScope();
                    if (!scope.ServiceProvider.UseEnvironment(test))
                        continue;
                    var ran = await scope.ServiceProvider.GetRequiredService<IBulkIssueService>().RunQueuedAsync(stoppingToken);
                    if (ran > 0)
                        logger.LogInformation("{Job} ran {Count} bulk-issue uploads (test: {Test})", nameof(BulkIssueProcessingJob), ran, test);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                // Never let a cycle's exception stop the host; the next tick tries again.
                logger.LogError(ex, "{Job} cycle failed", nameof(BulkIssueProcessingJob));
            }
        }
    }
}
