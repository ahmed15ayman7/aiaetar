using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

using Aiaetar.Services.Services.IntegrationService.Webhooks;

namespace Aiaetar.Services.BackgroundJobs;

// Drains the webhook outbox. Ten seconds is the same cadence as the email outbox: fast enough that a partner sees an
// event while the person who caused it is still on the screen.
public class WebhookDispatchJob(IServiceScopeFactory scopeFactory, ILogger<WebhookDispatchJob> logger) : BackgroundService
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
                    sent = await scope.ServiceProvider.GetRequiredService<IWebhookDispatchService>().DispatchDueAsync(BatchSize, stoppingToken);
                }
                while (sent == BatchSize && !stoppingToken.IsCancellationRequested);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "The webhook dispatch pass failed; the next one retries.");
            }
        }
    }
}
