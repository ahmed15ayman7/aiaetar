using System.Text.Json;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.IntegrationSpecifications;

namespace Aiaetar.Services.Services.IntegrationService.Webhooks;

// Writes one delivery row per subscribed endpoint, inside the caller's transaction and before its SaveChanges, so an
// event that was recorded always goes out and one that was rolled back never does.
public interface IWebhookOutbox
{
    Task EnqueueAsync(string eventType, object data, DateTime occurredAt, CancellationToken cancellationToken = default);
}

public class WebhookOutbox(IUnitOfWork unitOfWork) : IWebhookOutbox
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public async Task EnqueueAsync(string eventType, object data, DateTime occurredAt, CancellationToken cancellationToken = default)
    {
        var endpoints = await unitOfWork.Repository<WebhookEndpoint, Guid>().ListAllWithSpecAsync(new WebhookEndpointsForEventSpec(eventType));
        if (endpoints.Count == 0) return;

        var payload = JsonSerializer.Serialize(new { @event = eventType, occurredAt, data }, Json);
        var deliveries = unitOfWork.Repository<WebhookDelivery, Guid>();
        foreach (var endpoint in endpoints)
        {
            await deliveries.AddAsync(new WebhookDelivery
            {
                WebhookEndpointId = endpoint.Id,
                EventType = eventType,
                Payload = payload,
                Status = WebhookDeliveryStatus.Pending,
                NextAttemptAt = occurredAt,
                CreatedAt = occurredAt,
                UpdatedAt = occurredAt,
            });
        }
    }
}
