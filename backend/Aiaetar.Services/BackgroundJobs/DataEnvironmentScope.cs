using Microsoft.Extensions.DependencyInjection;

using Aiaetar.Data.Contexts;

namespace Aiaetar.Services.BackgroundJobs;

public static class DataEnvironmentScope
{
    // Points a job's fresh scope at the test or the real database. Call before resolving anything that reads data.
    // False when test is asked for and this deployment has no test database.
    public static bool UseEnvironment(this IServiceProvider services, bool test)
    {
        var environment = services.GetRequiredService<DataEnvironment>();
        if (test && !environment.TestAvailable)
            return false;
        environment.IsTest = test;
        return true;
    }
}
