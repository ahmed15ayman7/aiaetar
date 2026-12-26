using Microsoft.Extensions.Diagnostics.HealthChecks;

using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Tests.Unit;

// A deploy that ships code ahead of its schema must fail its readiness probe and say which migration is missing. The
// body is what a person reads at 2am, so it is pinned here rather than left to the framework's default text.
public class HealthResponseTests
{
    private static HealthReport Report(params (string Name, HealthStatus Status, string? Description)[] entries) =>
        new(
            entries.ToDictionary(
                entry => entry.Name,
                entry => new HealthReportEntry(entry.Status, entry.Description, TimeSpan.Zero, null, null)),
            TimeSpan.Zero);

    [Fact]
    public void A_healthy_report_says_only_healthy() =>
        HealthResponse.Describe(Report(("ready", HealthStatus.Healthy, null), ("migrations", HealthStatus.Healthy, null)))
            .Should().Be("Healthy");

    [Fact]
    public void Pending_migrations_are_named_in_the_body() =>
        HealthResponse.Describe(Report(
                ("ready", HealthStatus.Healthy, null),
                ("migrations", HealthStatus.Unhealthy, "1 migration(s) pending: 20261226012904_AddRegistrationPages")))
            .Should().Be("Unhealthy: migrations: 1 migration(s) pending: 20261226012904_AddRegistrationPages");

    [Fact]
    public void Every_failing_check_is_named_not_only_the_first() =>
        HealthResponse.Describe(Report(
                ("ready", HealthStatus.Unhealthy, "database"),
                ("migrations", HealthStatus.Unhealthy, "1 migration(s) pending: 20261226012904_AddRegistrationPages")))
            .Should().Be("Unhealthy: ready: database; migrations: 1 migration(s) pending: 20261226012904_AddRegistrationPages");

    [Fact]
    public void A_check_that_failed_without_a_description_is_still_named() =>
        HealthResponse.Describe(Report(("ready", HealthStatus.Unhealthy, null)))
            .Should().Be("Unhealthy: ready");
}
