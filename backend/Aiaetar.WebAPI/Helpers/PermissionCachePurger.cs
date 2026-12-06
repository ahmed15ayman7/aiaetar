using StackExchange.Redis;

namespace Aiaetar.WebAPI.Helpers;

// Role templates are compiled into the build, so a deployment that changes them leaves every cached permission set
// stale: the cache is only invalidated by user and delegation writes, and neither happens when a deploy lands. It is
// cleared once at startup instead, so the first request after a deploy reads the new catalog rather than serving the
// old set for up to the cache lifetime. Runs in the background: the API must start even when Redis is late, and the
// retries cover that window.
public class PermissionCachePurger(IConnectionMultiplexer redis, ILogger<PermissionCachePurger> logger) : IHostedService
{
    public const string Pattern = "aiaetar:permissions:user:*";

    private static readonly TimeSpan[] RetryDelays =
        [TimeSpan.Zero, TimeSpan.FromSeconds(2), TimeSpan.FromSeconds(5), TimeSpan.FromSeconds(10)];

    public Task StartAsync(CancellationToken cancellationToken)
    {
        _ = Task.Run(async () =>
        {
            try
            {
                await PurgeAsync(cancellationToken);
            }
            catch (OperationCanceledException)
            {
                // The host is stopping; the next start clears them.
            }
        });

        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    private async Task PurgeAsync(CancellationToken cancellationToken)
    {
        foreach (var delay in RetryDelays)
        {
            if (delay > TimeSpan.Zero)
                await Task.Delay(delay, cancellationToken);

            try
            {
                var removed = await DeleteAllAsync(cancellationToken);
                logger.LogInformation("Cleared {Count} cached permission sets at startup", removed);
                return;
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "The permission cache could not be cleared yet; retrying");
            }
        }

        logger.LogWarning("The permission cache was not cleared at startup; stale sets expire within their lifetime");
    }

    private async Task<int> DeleteAllAsync(CancellationToken cancellationToken)
    {
        var database = redis.GetDatabase();
        var removed = 0;

        foreach (var endpoint in redis.GetEndPoints())
        {
            var server = redis.GetServer(endpoint);
            if (!server.IsConnected || server.IsReplica)
                continue;

            var batch = new List<RedisKey>();
            await foreach (var key in server.KeysAsync(pattern: Pattern, pageSize: 250).WithCancellation(cancellationToken))
            {
                batch.Add(key);
                if (batch.Count < 250)
                    continue;

                removed += (int)await database.KeyDeleteAsync([.. batch]);
                batch.Clear();
            }

            if (batch.Count > 0)
                removed += (int)await database.KeyDeleteAsync([.. batch]);
        }

        return removed;
    }
}
