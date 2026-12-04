using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Diagnostics.HealthChecks;

using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Services.Services.FileService;

namespace Aiaetar.WebAPI.Helpers;

// Ready means every dependency a request needs answers: the database, the cache (Redis) and file storage.
public class ReadinessHealthCheck(IUnitOfWork unitOfWork, IDistributedCache cache, IFileStorage storage) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        // An unreachable store throws; the health-check service turns that into Unhealthy and logs it.
        if (!await unitOfWork.CanConnectAsync(cancellationToken))
            return HealthCheckResult.Unhealthy("database");

        await cache.GetAsync("aiaetar:health:ready", cancellationToken);
        await using var _ = await storage.GetAsync(FileBucket.Certificates, "health-check", cancellationToken);
        return HealthCheckResult.Healthy();
    }
}
