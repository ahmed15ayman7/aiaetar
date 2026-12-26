using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace Aiaetar.WebAPI.Helpers;

// The readiness body: "Healthy" while everything answers, and otherwise the checks that did not, with their reason, so
// a failed deploy says which migration is missing instead of only that it is unhealthy.
public static class HealthResponse
{
    public static Task WriteAsync(HttpContext context, HealthReport report)
    {
        context.Response.ContentType = "text/plain; charset=utf-8";
        return context.Response.WriteAsync(Describe(report));
    }

    public static string Describe(HealthReport report)
    {
        if (report.Status == HealthStatus.Healthy)
            return "Healthy";

        var reasons = report.Entries
            .Where(entry => entry.Value.Status != HealthStatus.Healthy)
            .Select(entry => string.IsNullOrWhiteSpace(entry.Value.Description) ? entry.Key : $"{entry.Key}: {entry.Value.Description}")
            .ToList();

        var headline = report.Status == HealthStatus.Degraded ? "Degraded" : "Unhealthy";
        return reasons.Count == 0 ? headline : $"{headline}: {string.Join("; ", reasons)}";
    }
}
