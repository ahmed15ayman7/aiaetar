using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.DependencyInjection.Extensions;

using Aiaetar.Data.Contexts;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Repositories;
using Aiaetar.Services.Helper;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Extensions;

// The real database, and (when ConnectionStrings:AiaetarTestDB is set) the test one staff switch to from the admin.
// A request asks for test with the X-Aiaetar-Environment header; DataEnvironment decides, and AiaetarDbContext follows.
// Services that must stay on the real database (accounts, sessions, permissions, settings) take the keyed "live"
// IUnitOfWork; on a live request it is the same instance as the plain one, so one request never holds two contexts.
public static class DatabaseServiceExtension
{
    public static IServiceCollection AddDatabases(this IServiceCollection services, IConfiguration configuration, string liveConnectionString)
    {
        services.AddDbContext<AiaetarDbContext>(options => options.UseNpgsql(liveConnectionString));

        if (ConnectionStringResolver.ResolveTest(configuration) is { } testConnectionString)
            services.AddKeyedSingleton(DataEnvironment.Test, (sp, _) => TestOptions(sp, b => b.UseNpgsql(testConnectionString)));

        services.AddScoped(sp =>
        {
            var available = sp.GetKeyedService<DbContextOptions<AiaetarDbContext>>(DataEnvironment.Test) is not null;
            var http = sp.GetService<IHttpContextAccessor>()?.HttpContext;
            return new DataEnvironment { TestAvailable = available, IsTest = available && http is not null && WantsTest(http) };
        });

        services.AddKeyedScoped(DataEnvironment.Live, (sp, _) =>
            ActivatorUtilities.CreateInstance<AiaetarDbContext>(sp, sp.GetRequiredService<DbContextOptions<AiaetarDbContext>>()));
        services.Replace(ServiceDescriptor.Scoped(sp => sp.GetRequiredService<DataEnvironment>().IsTest
            ? ActivatorUtilities.CreateInstance<AiaetarDbContext>(sp, sp.GetRequiredKeyedService<DbContextOptions<AiaetarDbContext>>(DataEnvironment.Test))
            : sp.GetRequiredKeyedService<AiaetarDbContext>(DataEnvironment.Live)));

        services.AddKeyedScoped<IUnitOfWork>(DataEnvironment.Live, (sp, _) => sp.GetRequiredService<DataEnvironment>().IsTest
            ? new UnitOfWork(sp.GetRequiredKeyedService<AiaetarDbContext>(DataEnvironment.Live))
            : sp.GetRequiredService<IUnitOfWork>());

        services.AddKeyedScoped<IDistributedCache>(DataEnvironment.DataCache, (sp, _) =>
            new EnvironmentCache(sp.GetRequiredService<IDistributedCache>(), sp.GetRequiredService<DataEnvironment>()));

        return services;
    }

    // With the application's services, as AddDbContext does: Identity reads its schema version (passkeys) from them, and
    // without it the test model would lack the passkeys table and differ from the migrations.
    public static DbContextOptions<AiaetarDbContext> TestOptions(IServiceProvider services, Action<DbContextOptionsBuilder<AiaetarDbContext>> provider)
    {
        var builder = new DbContextOptionsBuilder<AiaetarDbContext>().UseApplicationServiceProvider(services);
        provider(builder);
        return builder.Options;
    }

    // The header asks for test, and the endpoint isn't one that always works on real data.
    public static bool WantsTest(HttpContext http) =>
        string.Equals(http.Request.Headers[DataEnvironment.Header], DataEnvironment.Test, StringComparison.OrdinalIgnoreCase)
        && http.GetEndpoint()?.Metadata.GetMetadata<LiveDataAttribute>() is null;
}
