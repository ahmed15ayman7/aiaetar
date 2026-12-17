using StackExchange.Redis;

namespace Aiaetar.WebAPI.Extensions;

public static class CacheServiceExtension
{
    // Registers one shared Redis connection (Singleton) and IDistributedCache on top of it.
    // The connection is handed back so Data Protection can reuse it instead of opening a second one.
    // Redis:UseInMemory swaps it for the process's own memory cache and returns null: the end-to-end stack runs on a
    // laptop or a CI job with no Redis, the same swap the backend integration tests make.
    public static IServiceCollection AddCaching(
        this IServiceCollection services,
        IConfiguration configuration,
        out IConnectionMultiplexer? redis)
    {
        if (configuration.GetValue<bool>("Redis:UseInMemory"))
        {
            services.AddDistributedMemoryCache();
            redis = null;
            return services;
        }

        var connectionString = configuration["Redis:ConnectionString"];
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException(
                "Redis:ConnectionString is not set. Set it in appsettings.Development.json or the Redis__ConnectionString environment variable.");

        var options = ConfigurationOptions.Parse(connectionString);
        options.AbortOnConnectFail = false; // keep retrying in the background instead of failing startup

        var multiplexer = ConnectionMultiplexer.Connect(options);
        redis = multiplexer;

        services.AddSingleton<IConnectionMultiplexer>(multiplexer);
        services.AddStackExchangeRedisCache(cache =>
        {
            // No InstanceName: every key already starts with "aiaetar:" (CLAUDE.md "Caching"), and a prefix here
            // doubled it ("aiaetar:aiaetar:...").
            cache.ConnectionMultiplexerFactory = () => Task.FromResult<IConnectionMultiplexer>(multiplexer);
        });

        return services;
    }
}
