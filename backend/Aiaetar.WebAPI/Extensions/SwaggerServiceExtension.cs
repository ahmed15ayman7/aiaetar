using Asp.Versioning.ApiExplorer;

namespace Aiaetar.WebAPI.Extensions;

public static class SwaggerServiceExtension
{
    public static IServiceCollection AddSwaggerDocumentation(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();

        // Temporary provider used only to read the already-registered API version descriptions —
        // resolves no scoped services, so this is safe despite the ASP0000 warning.
#pragma warning disable ASP0000
        using var tempProvider = services.BuildServiceProvider();
#pragma warning restore ASP0000
        // AV0027 is about minimal APIs mapped after Build(); every versioned endpoint here is a controller.
#pragma warning disable AV0027
        var versionProvider = tempProvider.GetRequiredService<IApiVersionDescriptionProvider>();
#pragma warning restore AV0027

        foreach (var description in versionProvider.ApiVersionDescriptions)
        {
            services.AddOpenApiDocument(config =>
            {
                config.DocumentName = description.GroupName;
                config.ApiGroupNames = [description.GroupName];
                config.Version = description.ApiVersion.ToString();
                config.Title = "AIAETAR API";
            });
        }

        return services;
    }
}
