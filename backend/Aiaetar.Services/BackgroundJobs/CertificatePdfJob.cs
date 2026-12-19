using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

using Aiaetar.Services.Services.CertificatePdfService;

namespace Aiaetar.Services.BackgroundJobs;

// Makes the signed PDF of every approved version. Approval only marks the version Pending, so a slow or failed
// render never holds up (or rolls back) an approval, and a restart picks up where it left off.
public class CertificatePdfJob(IServiceScopeFactory scopeFactory, ILogger<CertificatePdfJob> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(5);
    private const int BatchSize = 10;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval);
        while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                // A full batch means more may be waiting (bulk approval of 200): keep going without waiting a tick.
                // Test certificates get their PDFs too, or the test environment could never show one.
                foreach (var test in new[] { false, true })
                {
                    int rendered;
                    do
                    {
                        await using var scope = scopeFactory.CreateAsyncScope();
                        if (!scope.ServiceProvider.UseEnvironment(test))
                            break;
                        rendered = await scope.ServiceProvider.GetRequiredService<ICertificatePdfService>().RenderPendingAsync(BatchSize, stoppingToken);
                        if (rendered > 0)
                            logger.LogInformation("{Job} rendered {Count} certificate PDFs (test: {Test})", nameof(CertificatePdfJob), rendered, test);
                    }
                    while (rendered == BatchSize && !stoppingToken.IsCancellationRequested);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                // Never let a cycle's exception stop the host; the next tick tries again.
                logger.LogError(ex, "{Job} cycle failed", nameof(CertificatePdfJob));
            }
        }
    }
}
