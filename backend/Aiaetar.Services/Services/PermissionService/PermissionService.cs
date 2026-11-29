using System.Text.Json;

using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.IdentitySpecifications;

namespace Aiaetar.Services.Services.PermissionService;

public class PermissionService(
    IUnitOfWork unitOfWork,
    IDistributedCache cache,
    ILogger<PermissionService> logger) : IPermissionService
{
    // Read on every authorized request, changed rarely; every write that changes it invalidates the key.
    private static readonly DistributedCacheEntryOptions CacheOptions = new()
    {
        AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(15),
    };

    public static string CacheKey(Guid userId) => $"aiaetar:permissions:user:{userId}";

    public async Task<IReadOnlySet<string>> GetEffectivePermissionsAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var cached = await cache.GetStringAsync(CacheKey(userId), cancellationToken);
        if (cached is not null)
            return JsonSerializer.Deserialize<HashSet<string>>(cached) ?? [];

        var user = await unitOfWork.Repository<User, Guid>().GetByIdWithSpecAsync(new UserWithSpecs(userId));
        var permissions = user is { IsActive: true } ? PermissionCalculator.Compute(user) : [];

        await cache.SetStringAsync(CacheKey(userId), JsonSerializer.Serialize(permissions), CacheOptions, cancellationToken);
        logger.LogInformation("Loaded {Count} permissions for user {UserId}", permissions.Count, userId);
        return permissions;
    }

    public Task InvalidateAsync(Guid userId, CancellationToken cancellationToken = default) =>
        cache.RemoveAsync(CacheKey(userId), cancellationToken);
}
