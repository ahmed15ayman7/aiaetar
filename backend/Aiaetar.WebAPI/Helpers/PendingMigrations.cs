using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

using Aiaetar.Data.Contexts;

namespace Aiaetar.WebAPI.Helpers;

// What the code carries and the database has not run yet. Read-only on purpose: this deployment's migrations are a
// deploy step applied by hand, so nothing here may apply one. A deploy that ships code ahead of its schema used to
// look healthy, because /health answered 200 whether or not the database had caught up.
public static class PendingMigrations
{
    public static async Task<IReadOnlyList<string>> GetAsync(AiaetarDbContext context, CancellationToken cancellationToken)
    {
        var inCode = context.Database.GetMigrations().OrderBy(migration => migration, StringComparer.Ordinal).ToList();
        if (inCode.Count == 0)
            return [];

        var history = context.Database.GetService<IHistoryRepository>();
        if (!await history.ExistsAsync(cancellationToken))
        {
            // No history table means this database was never migrated: the test host builds its schema with
            // EnsureCreated, and there is nothing to compare. A Postgres deployment without one has run no migration
            // at all, which is the same drift in its worst form, so it is reported rather than excused.
            return IsPostgres(context) ? inCode : [];
        }

        var applied = (await context.Database.GetAppliedMigrationsAsync(cancellationToken)).ToHashSet(StringComparer.Ordinal);
        return inCode.Where(migration => !applied.Contains(migration)).ToList();
    }

    private static bool IsPostgres(AiaetarDbContext context) =>
        context.Database.ProviderName?.Contains("Npgsql", StringComparison.OrdinalIgnoreCase) == true;

    // Said once at startup, so a deploy's own log shows it without anyone polling the probe.
    public static void ReportWhenStarted(this WebApplication app) =>
        app.Lifetime.ApplicationStarted.Register(() => _ = Task.Run(async () =>
        {
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(10));
            try
            {
                await using var scope = app.Services.CreateAsyncScope();
                var pending = await GetAsync(scope.ServiceProvider.GetRequiredService<AiaetarDbContext>(), timeout.Token);
                if (pending.Count == 0)
                    app.Logger.LogInformation("Database migrations: the code carries nothing the database has not run.");
                else
                    app.Logger.LogWarning(
                        "The database is behind the code: {Count} migration(s) not applied: {Migrations}. Apply them by hand; the app never migrates outside Development.",
                        pending.Count, string.Join(", ", pending));
            }
            catch (Exception exception)
            {
                // A database that is not up yet is the readiness probe's business, not a reason to fail the start.
                app.Logger.LogWarning(exception, "Could not compare the database's migrations with the code.");
            }
        }));
}
