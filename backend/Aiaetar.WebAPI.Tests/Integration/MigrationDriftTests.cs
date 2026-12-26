using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using Aiaetar.Data.Contexts;
using Aiaetar.WebAPI.Helpers;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration;

// A deploy that ships code ahead of its schema must fail readiness instead of serving a feature whose tables are
// missing. The test host's database is built with EnsureCreated, so these tests build the migration history by hand:
// one row per migration the database is meant to have run, and the last one left out.
public class MigrationDriftTests
{
    private const string CreateHistory =
        "CREATE TABLE \"__EFMigrationsHistory\" (\"MigrationId\" TEXT NOT NULL PRIMARY KEY, \"ProductVersion\" TEXT NOT NULL)";

    // Everything the code carries, applied except the newest, as a database would look mid-deploy.
    private static async Task<(AiaetarDbContext Context, string Missing)> DatabaseOneMigrationBehindAsync(IServiceProvider services)
    {
        var scope = services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
        var inCode = context.Database.GetMigrations().OrderBy(migration => migration, StringComparer.Ordinal).ToList();

        await context.Database.ExecuteSqlRawAsync(CreateHistory, TestContext.Current.CancellationToken);
        foreach (var migration in inCode.Take(inCode.Count - 1))
            await context.Database.ExecuteSqlRawAsync(
                "INSERT INTO \"__EFMigrationsHistory\" VALUES ({0}, {1})", migration, "10.0.16");

        return (context, inCode[^1]);
    }

    [Fact]
    public async Task A_database_that_never_migrated_has_nothing_to_compare()
    {
        using var factory = new ApiFactory();
        await using var scope = factory.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();

        var pending = await PendingMigrations.GetAsync(context, TestContext.Current.CancellationToken);

        pending.Should().BeEmpty();
    }

    [Fact]
    public async Task A_migration_the_database_has_not_run_is_named()
    {
        using var factory = new ApiFactory();
        var (context, missing) = await DatabaseOneMigrationBehindAsync(factory.Services);

        var pending = await PendingMigrations.GetAsync(context, TestContext.Current.CancellationToken);

        pending.Should().Equal(missing);
    }

    [Fact]
    public async Task The_ready_probe_turns_unhealthy_and_names_the_pending_migration()
    {
        using var factory = new ApiFactory();
        var client = factory.CreateClient();
        (await client.GetStringAsync("/health/ready", TestContext.Current.CancellationToken)).Should().Be("Healthy");

        var (_, missing) = await DatabaseOneMigrationBehindAsync(factory.Services);

        var response = await client.GetAsync("/health/ready", TestContext.Current.CancellationToken);

        response.StatusCode.Should().Be(System.Net.HttpStatusCode.ServiceUnavailable);
        (await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken))
            .Should().Be($"Unhealthy: migrations: 1 migration(s) pending: {missing}");
    }

    [Fact]
    public async Task Applying_the_missing_migration_makes_it_ready_again()
    {
        using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (context, missing) = await DatabaseOneMigrationBehindAsync(factory.Services);

        await context.Database.ExecuteSqlRawAsync(
            "INSERT INTO \"__EFMigrationsHistory\" VALUES ({0}, {1})", missing, "10.0.16");

        var response = await client.GetAsync("/health/ready", TestContext.Current.CancellationToken);

        response.StatusCode.Should().Be(System.Net.HttpStatusCode.OK);
        (await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken)).Should().Be("Healthy");
    }
}
