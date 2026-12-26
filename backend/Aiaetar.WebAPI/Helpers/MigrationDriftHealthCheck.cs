using Microsoft.Extensions.Diagnostics.HealthChecks;

using Aiaetar.Data.Contexts;

namespace Aiaetar.WebAPI.Helpers;

// Ready also means the database has run every migration the code carries. One query against the history table per
// probe: it is a few rows, and it is what makes a code-ahead-of-schema deploy fail its readiness check instead of
// serving a feature whose tables are missing.
public class MigrationDriftHealthCheck(IServiceScopeFactory scopeFactory) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var pending = await PendingMigrations.GetAsync(scope.ServiceProvider.GetRequiredService<AiaetarDbContext>(), cancellationToken);

        if (pending.Count == 0)
            return HealthCheckResult.Healthy();

        return HealthCheckResult.Unhealthy(
            $"{pending.Count} migration(s) pending: {string.Join(", ", pending)}",
            data: new Dictionary<string, object> { ["pendingMigrations"] = pending });
    }
}
