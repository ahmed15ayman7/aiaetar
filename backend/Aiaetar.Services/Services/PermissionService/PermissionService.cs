using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Repository.Specifications.IdentitySpecifications;
using Aiaetar.Services.Authorization;

namespace Aiaetar.Services.Services.PermissionService;

public class PermissionService(
    [FromKeyedServices(DataEnvironment.Live)] IUnitOfWork unitOfWork,
    IDistributedCache cache,
    TimeProvider timeProvider,
    ILogger<PermissionService> logger) : IPermissionService
{
    // Read on every authorized request, changed rarely; every write that changes it invalidates the key.
    private static readonly TimeSpan CacheLifetime = TimeSpan.FromMinutes(15);

    // The key carries a fingerprint of the role templates, so a deploy that changes what a role grants never serves
    // the previous build's cached sets.
    private static readonly string TemplatesVersion = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(
        string.Join('|', RoleTemplates.All.OrderBy(r => r.Name, StringComparer.Ordinal)
            .Select(r => r.Name + ':' + string.Join(',', r.Permissions.Order(StringComparer.Ordinal)))))))[..12].ToLowerInvariant();

    public static string CacheKey(Guid userId) => $"aiaetar:permissions:{TemplatesVersion}:user:{userId}";

    public async Task<IReadOnlySet<string>> GetEffectivePermissionsAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var cached = await cache.GetStringAsync(CacheKey(userId), cancellationToken);
        if (cached is not null)
            return JsonSerializer.Deserialize<HashSet<string>>(cached) ?? [];

        var now = timeProvider.GetUtcNow().UtcDateTime;
        var user = await unitOfWork.Repository<User, Guid>().GetByIdWithSpecAsync(new UserWithSpecs(userId));
        // A facility's own account holds no institute permission, whatever rows it may have.
        var isStaff = user is { IsActive: true, FacilityId: null };
        var permissions = isStaff ? PermissionCalculator.Compute(user!) : [];

        // A live approval delegation lends certificates.approve. The cache entry ends at the next start or end of a
        // delegation, so the permission appears and disappears on time instead of up to 15 minutes late.
        var lifetime = CacheLifetime;
        if (isStaff)
        {
            var delegations = await unitOfWork.Repository<ApprovalDelegation, Guid>()
                .ListAllWithSpecAsync(ApprovalDelegationWithSpecs.ForDelegate(userId, now));
            if (delegations.Any(d => d.StartsAt <= now))
                permissions.Add(Permissions.CertificatesApprove);

            foreach (var boundary in delegations.Select(d => d.StartsAt > now ? d.StartsAt : d.EndsAt))
                lifetime = TimeSpan.FromTicks(Math.Min(lifetime.Ticks, Math.Max(TimeSpan.FromSeconds(1).Ticks, (boundary - now).Ticks)));
        }

        await cache.SetStringAsync(CacheKey(userId), JsonSerializer.Serialize(permissions),
            new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = lifetime }, cancellationToken);
        logger.LogInformation("Loaded {Count} permissions for user {UserId}", permissions.Count, userId);
        return permissions;
    }

    public Task InvalidateAsync(Guid userId, CancellationToken cancellationToken = default) =>
        cache.RemoveAsync(CacheKey(userId), cancellationToken);
}
