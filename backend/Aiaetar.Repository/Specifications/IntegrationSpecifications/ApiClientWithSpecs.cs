using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.IntegrationSpecifications;

public class ApiClientWithSpecs : BaseSpecification<ApiClient>
{
    // The admin list: active parties first, then by name, because a retired party is history rather than a daily row.
    public ApiClientWithSpecs()
    {
        ApplyOrderByDescending(x => x.IsActive);
        ApplyThenBy(x => x.Name);
    }

    public ApiClientWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
    }
}

public class ApiKeyWithSpecs : BaseSpecification<ApiKey>
{
    public ApiKeyWithSpecs(Guid clientId)
        : base(x => x.ApiClientId == clientId)
    {
        ApplyOrderByDescending(x => x.CreatedAt);
    }

    // A presented key: one row by prefix, with its party, because the party's own state decides whether the key works.
    public ApiKeyWithSpecs(string prefix)
        : base(x => x.Prefix == prefix)
    {
        AddInclude(x => x.ApiClient);
    }
}

public class WebhookEndpointsForEventSpec : BaseSpecification<WebhookEndpoint>
{
    // Read whole and filtered in memory: an institute has a handful of endpoints, and the event list is a JSON array
    // that differs between providers. A query that pages through it would be slower than reading the rows.
    public WebhookEndpointsForEventSpec(string eventType)
        : base(x => x.IsActive && x.ApiClient.IsActive && x.Events.Contains(eventType))
    {
    }
}

public class WebhookEndpointsWithSpecs : BaseSpecification<WebhookEndpoint>
{
    public WebhookEndpointsWithSpecs()
    {
        AddInclude(x => x.ApiClient);
        ApplyOrderBy(x => x.Url);
    }

    public WebhookEndpointsWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddInclude(x => x.ApiClient);
    }
}

public class WebhookDeliveriesWithSpecs : BaseSpecification<WebhookDelivery>
{
    // The admin log for one endpoint, newest first.
    public WebhookDeliveriesWithSpecs(Guid endpointId, int pageIndex, int pageSize)
        : base(x => x.WebhookEndpointId == endpointId)
    {
        ApplyOrderByDescending(x => x.CreatedAt);
        ApplyPaging(pageSize * (pageIndex - 1), pageSize);
    }

    public WebhookDeliveriesWithSpecs()
    {
        ApplyOrderByDescending(x => x.CreatedAt);
    }
}

public class WebhookDeliveryWithSpecs : BaseSpecification<WebhookDelivery>
{
    public WebhookDeliveryWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddInclude(x => x.WebhookEndpoint);
    }
}

public class DueWebhookDeliveries : BaseSpecification<WebhookDelivery>
{
    public DueWebhookDeliveries(DateTime now, int take)
        : base(x => x.Status == Data.Enums.WebhookDeliveryStatus.Pending && x.NextAttemptAt <= now)
    {
        AddInclude(x => x.WebhookEndpoint);
        ApplyOrderBy(x => x.NextAttemptAt);
        ApplyPaging(0, take);
    }
}
