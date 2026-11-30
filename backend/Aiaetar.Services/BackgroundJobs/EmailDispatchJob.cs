using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

using Aiaetar.Services.Services.NotificationService;

namespace Aiaetar.Services.BackgroundJobs;

// Sends the outbox. Requests only write messages; this sends them, retries failures with growing gaps, and keeps
// within the mail server's daily allowance.
public class EmailDispatchJob(IServiceScopeFactory scopeFactory, ILogger<EmailDispatchJob> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(10);
    private const int BatchSize = 20;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval);
        while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                int sent;
                do
                {
                    await using var scope = scopeFactory.CreateAsyncScope();
                    sent = await scope.ServiceProvider.GetRequiredService<IEmailOutboxService>().DispatchDueAsync(BatchSize, stoppingToken);
                }
                while (sent == BatchSize && !stoppingToken.IsCancellationRequested);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "{Job} cycle failed", nameof(EmailDispatchJob));
            }
        }
    }
}
