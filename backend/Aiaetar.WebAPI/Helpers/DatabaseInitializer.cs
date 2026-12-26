using Microsoft.EntityFrameworkCore;

using Aiaetar.Data.Contexts;
using Aiaetar.Services.BackgroundJobs;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.SettingsService;

namespace Aiaetar.WebAPI.Helpers;

// Runs once when the host starts, before it accepts requests. It's a hosted service rather than inline
// Program.cs code so integration tests can swap it for a SQLite schema.
// Development: migrate (scaffold edge case 9), seed roles and the first CEO, then mock data (edge case 11).
// Every other environment: migrations are an explicit deploy step, so only the role/admin seed runs.
public class DatabaseInitializer(IServiceScopeFactory scopeFactory, IHostEnvironment environment, IConfiguration configuration,
    ILogger<DatabaseInitializer> logger) : IHostedService
{
    public async Task StartAsync(CancellationToken cancellationToken)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();

        if (environment.IsDevelopment())
            await context.Database.MigrateAsync(cancellationToken);

        await IdentitySeeder.SeedAsync(scope.ServiceProvider, configuration, logger);
        await CertificateTemplateSeeder.SeedAsync(context, logger);
        await EmailTemplateSeeder.SeedAsync(context, logger);
        await KnowledgeSeeder.SeedAsync(context, logger);

        // The settings row is seeded from this deployment's environment values, so day one changes nothing. A
        // deployment that lands before its migration must still start: the API falls back to the same values.
        try
        {
            await scope.ServiceProvider.GetRequiredService<ISystemSettingsService>().EnsureSeededAsync(cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "System settings were not seeded; the environment values stay in force");
        }

        if (environment.IsDevelopment())
            await MockDataSeeder.SeedAsync(context, scope.ServiceProvider.GetRequiredService<Aiaetar.Data.Security.IFieldEncryptor>(),
                scope.ServiceProvider.GetRequiredService<IFileStorage>());

        // Like the settings: a deployment that lands before its migration must still start. The next start retries.
        try
        {
            await ImsRegistrationSeeder.SeedAsync(context, logger);
        }
        catch (Exception ex)
        {
            context.ChangeTracker.Clear();
            logger.LogError(ex, "The IMS registration page was not seeded; apply the migration and restart");
        }

        await InitializeTestDatabaseAsync(cancellationToken);
    }

    // The test database gets the same templates, so certificates and emails can be tried there. Its data stays empty
    // until staff add some; accounts are copied in on first use (TestUserMirror).
    private async Task InitializeTestDatabaseAsync(CancellationToken cancellationToken)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        if (!scope.ServiceProvider.UseEnvironment(test: true))
            return;

        var context = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
        if (environment.IsDevelopment())
            await context.Database.MigrateAsync(cancellationToken);

        await CertificateTemplateSeeder.SeedAsync(context, logger);
        await EmailTemplateSeeder.SeedAsync(context, logger);
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
