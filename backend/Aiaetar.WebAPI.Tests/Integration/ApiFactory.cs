using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Aiaetar.WebAPI.Tests.Integration;

// Boots the real pipeline in a "Testing" environment: no migrations, no seeding, no Swagger.
// Postgres and Redis are only contacted lazily, so these tests don't need either running.
public class ApiFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        // UseSetting, not ConfigureAppConfiguration: Program.cs reads these before Build(), and only
        // host settings are visible that early under minimal hosting.
        builder.UseSetting("ConnectionStrings:AiaetarDB", "Host=localhost;Database=aiaetar_test;Username=test;Password=test");
        builder.UseSetting("Redis:ConnectionString", "localhost:6379");
        builder.UseSetting("Jwt:Key", "test-signing-key-that-is-at-least-32-bytes-long");
        builder.UseSetting("Cors:AllowedOrigins:0", "http://localhost:3000");
    }
}
