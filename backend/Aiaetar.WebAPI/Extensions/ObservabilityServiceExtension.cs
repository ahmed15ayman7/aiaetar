using OpenTelemetry;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

namespace Aiaetar.WebAPI.Extensions;

public static class ObservabilityServiceExtension
{
    public static IServiceCollection AddObservability(this IServiceCollection services, IConfiguration configuration)
    {
        // The OTLP target (Seq, Grafana, Jaeger, ...) isn't chosen yet. Without an endpoint, telemetry is
        // still collected in-process but not exported, so nothing tries to reach a collector that doesn't exist.
        var otlpEndpoint = configuration["OTEL_EXPORTER_OTLP_ENDPOINT"];
        var export = !string.IsNullOrWhiteSpace(otlpEndpoint);

        var builder = services.AddOpenTelemetry()
            .ConfigureResource(resource => resource.AddService("aiaetar-api"))
            .WithTracing(tracing => tracing
                .AddAspNetCoreInstrumentation()
                .AddHttpClientInstrumentation()
                .AddEntityFrameworkCoreInstrumentation())
            .WithMetrics(metrics => metrics
                .AddAspNetCoreInstrumentation()
                .AddHttpClientInstrumentation()
                .AddRuntimeInstrumentation());

        if (export)
            builder.UseOtlpExporter();

        return services;
    }
}
