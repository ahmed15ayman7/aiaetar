using StackExchange.Redis;

namespace Aiaetar.WebAPI.Extensions;

public static class CacheServiceExtension
{
    // Registers one shared Redis connection (Singleton) and IDistributedCache on top of it.
    // The connection is handed back so Data Protection can reuse it instead of opening a second one.
    public static IServiceCollection AddCaching(
        this IServiceCollection services,
        IConfiguration configuration,
        out IConnectionMultiplexer redis)
    {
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
            cache.ConnectionMultiplexerFactory = () => Task.FromResult<IConnectionMultiplexer>(multiplexer);
            cache.InstanceName = "aiaetar:";
        });

        return services;
    }
}
