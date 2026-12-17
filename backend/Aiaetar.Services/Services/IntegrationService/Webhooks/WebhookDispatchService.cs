using System.Text.Json;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.IntegrationSpecifications;
using Aiaetar.Services.Helper;

namespace Aiaetar.Services.Services.IntegrationService.Webhooks;

public interface IWebhookDispatchService
{
    // Sends what is due and records what came back. Returns how many deliveries it attempted.
    Task<int> DispatchDueAsync(int take, CancellationToken cancellationToken = default);

    // An admin asking for one delivery again, whatever its state.
    Task<ServiceResult> RetryAsync(Guid deliveryId, CancellationToken cancellationToken = default);
}

public class WebhookDispatchService(
    IUnitOfWork unitOfWork,
    IIntegrationAdapter adapter,
    TimeProvider timeProvider) : IWebhookDispatchService
{
    // 1m, 5m, 15m, 1h, 6h: a receiver that is down for a night still gets the event in the morning.
    private static readonly TimeSpan[] Backoff =
    [
        TimeSpan.FromMinutes(1), TimeSpan.FromMinutes(5), TimeSpan.FromMinutes(15),
        TimeSpan.FromHours(1), TimeSpan.FromHours(6),
    ];

    public const int MaxAttempts = 6;

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<int> DispatchDueAsync(int take, CancellationToken cancellationToken = default)
    {
        var now = Now;
        var due = await unitOfWork.Repository<WebhookDelivery, Guid>().ListAllWithSpecAsync(new DueWebhookDeliveries(now, take));
        if (due.Count == 0) return 0;

        var deliveries = unitOfWork.Repository<WebhookDelivery, Guid>();
        foreach (var delivery in due)
        {
            var endpoint = delivery.WebhookEndpoint;
            var response = await adapter.SendAsync(new WebhookMessage(
                delivery.Id, endpoint.Id, endpoint.Url, endpoint.Secret, delivery.EventType, delivery.Payload, delivery.CreatedAt), cancellationToken);

            delivery.Attempts += 1;
            delivery.LastAttemptAt = now;
            delivery.ResponseStatus = response.StatusCode;
            delivery.ResponseBody = response.Body ?? response.Error;
            delivery.UpdatedAt = now;

            if (response.Delivered)
            {
                delivery.Status = WebhookDeliveryStatus.Delivered;
                delivery.DeliveredAt = now;
            }
            else if (delivery.Attempts >= MaxAttempts)
            {
                // Out of attempts: the record keeps the last answer, which is what a partner is told when they ask.
                delivery.Status = WebhookDeliveryStatus.Failed;
            }
            else
            {
                delivery.NextAttemptAt = now + Backoff[Math.Min(delivery.Attempts - 1, Backoff.Length - 1)];
            }

            deliveries.Update(delivery);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return due.Count;
    }

    public async Task<ServiceResult> RetryAsync(Guid deliveryId, CancellationToken cancellationToken = default)
    {
        var repo = unitOfWork.Repository<WebhookDelivery, Guid>();
        var delivery = await repo.GetByIdWithSpecAsync(new WebhookDeliveryWithSpecs(deliveryId));
        if (delivery is null) return ServiceResult.NotFound("This delivery was not found.", ErrorCodes.ResourceNotFound);

        var now = Now;
        delivery.Status = WebhookDeliveryStatus.Pending;
        delivery.Attempts = 0;
        delivery.NextAttemptAt = now;
        delivery.UpdatedAt = now;
        repo.Update(delivery);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return ServiceResult.Ok("The delivery is queued again.");
    }
}
