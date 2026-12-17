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
