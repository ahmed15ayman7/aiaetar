using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Contexts;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Tests.Common;

// The real pipeline in a "Testing" environment, on an in-memory SQLite database seeded with the same sample
// accounts as Development. Redis is swapped for in-memory equivalents, so no external service is needed.
// Behaviour that depends on Postgres itself belongs in Testcontainers-based tests (CLAUDE.md "Testing discipline").
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");

    public ApiFactory() => _connection.Open();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        // UseSetting, not ConfigureAppConfiguration: Program.cs reads these before Build(), and only
        // host settings are visible that early under minimal hosting.
        builder.UseSetting("ConnectionStrings:AiaetarDB", "Host=unused;Database=unused;Username=unused;Password=unused");
        builder.UseSetting("Redis:ConnectionString", "localhost:6379,connectTimeout=100");
        builder.UseSetting("Jwt:Key", "test-signing-key-that-is-at-least-32-bytes-long");
        builder.UseSetting("Cors:AllowedOrigins:0", "http://localhost:3000");
        builder.UseSetting("RateLimiting:AuthPermitLimit", "1000");
        builder.UseSetting("RateLimiting:GeneralPermitLimit", "1000");
        builder.UseSetting("Encryption:Keys:1", TestKeys.EncryptionKey);
        builder.UseSetting("Encryption:HmacKey", TestKeys.HmacKey);

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<DbContextOptions<AiaetarDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<AiaetarDbContext>>();
            services.AddDbContext<AiaetarDbContext>(options => options.UseSqlite(_connection));

            services.RemoveAll<IDistributedCache>();
            services.AddSingleton<IDistributedCache>(new MemoryDistributedCache(Options.Create(new MemoryDistributedCacheOptions())));
            services.AddDataProtection().UseEphemeralDataProtectionProvider();

            var initializer = services.Single(d => d.ImplementationType == typeof(DatabaseInitializer));
            services.Remove(initializer);
            services.AddHostedService<TestDatabaseInitializer>();
        });
    }

    // Reads a column straight from the database, bypassing EF's decryption — to prove what is stored at rest.
    public string? ReadRaw(string sql)
    {
        using var command = _connection.CreateCommand();
        command.CommandText = sql;
        return command.ExecuteScalar()?.ToString();
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing)
            _connection.Dispose();
    }

    private sealed class TestDatabaseInitializer(IServiceScopeFactory scopeFactory, IConfiguration configuration,
        Microsoft.Extensions.Logging.ILogger<TestDatabaseInitializer> logger) : IHostedService
    {
        public async Task StartAsync(CancellationToken cancellationToken)
        {
            await using var scope = scopeFactory.CreateAsyncScope();
            var context = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
            await context.Database.EnsureCreatedAsync(cancellationToken);
            await IdentitySeeder.SeedAsync(scope.ServiceProvider, configuration, logger);
            await CertificateTemplateSeeder.SeedAsync(context, logger);
            await MockDataSeeder.SeedUsersAsync(context);
            await MockDataSeeder.SeedPeopleAsync(context, scope.ServiceProvider.GetRequiredService<Aiaetar.Data.Security.IFieldEncryptor>());
            await MockDataSeeder.SeedProgramsAsync(context);
            await MockDataSeeder.SeedCertificatesAsync(context);
        }

        public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }
}
