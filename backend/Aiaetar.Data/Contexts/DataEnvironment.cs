namespace Aiaetar.Data.Contexts;

// Which database this scope's data comes from: the real one, or the test copy staff try things in.
// Accounts, sessions, permissions and settings always come from the real database (the keyed "live" services);
// everything else follows IsTest, which is fixed before the first AiaetarDbContext of the scope is created.
public sealed class DataEnvironment
{
    public const string Header = "X-Aiaetar-Environment";
    public const string Test = "test";

    // DI key of the services that must always read the real database.
    public const string Live = "live";

    // DI key of the cache that keeps test entries apart from live ones.
    public const string DataCache = "data";

    // A test database is configured on this deployment.
    public bool TestAvailable { get; init; }

    public bool IsTest { get; set; }
}
