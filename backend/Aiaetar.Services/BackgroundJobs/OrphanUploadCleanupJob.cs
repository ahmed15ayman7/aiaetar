using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

using Aiaetar.Services.Services.FileService;

namespace Aiaetar.Services.BackgroundJobs;

// Public magazine uploads happen before the form is sent. A writer who never sends it leaves a file nobody owns:
// this removes those a day after they were uploaded.
public class OrphanUploadCleanupJob(IServiceScopeFactory scopeFactory, ILogger<OrphanUploadCleanupJob> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(1);
    private const int BatchSize = 100;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval);
        while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                await using var scope = scopeFactory.CreateAsyncScope();
                await scope.ServiceProvider.GetRequiredService<IFileService>().CleanupOrphanSubmissionUploadsAsync(BatchSize, stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "{Job} cycle failed", nameof(OrphanUploadCleanupJob));
            }
        }
    }
}
