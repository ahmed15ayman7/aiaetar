using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

using Aiaetar.Services.Services.ManualService;

namespace Aiaetar.Services.BackgroundJobs;

// Reads uploaded manuals, one after the other: a scanned one takes minutes, far longer than a request may.
public class ManualReadingJob(IServiceScopeFactory scopeFactory, ILogger<ManualReadingJob> logger) : BackgroundService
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
                    await scope.ServiceProvider.GetRequiredService<IManualReadingService>().ReadNextAsync(stoppingToken);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                // Never let a cycle's exception stop the host; the next tick tries again.
                logger.LogError(ex, "{Job} cycle failed", nameof(ManualReadingJob));
            }
        }
    }
}
