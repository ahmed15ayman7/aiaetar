using Aiaetar.Data.Auditing;
using Aiaetar.Data.Contexts;
using Aiaetar.Data.Security;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Tools;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Caching.StackExchangeRedis;
using Microsoft.Extensions.Options;

using StackExchange.Redis;

// One-off data tasks, run by hand against a database. Nothing here runs at startup, and nothing here is called by the
// API: these are the jobs that are not worth a screen, and they say what they will do before they do it.
//
//   import-programs   read the website's programme catalogue, create or update it, and clear its cached copy
//
//   dotnet run --project backend/Aiaetar.Tools -- import-programs --dry-run
//   dotnet run --project backend/Aiaetar.Tools -- import-programs
//
// The file defaults to data/programs-58.csv next to the tool. The database comes from --connection or
// ConnectionStrings__Default, and Redis from --redis or Redis__ConnectionString: both are the variables the API reads.
// The cache is not optional on a real run - the site caches the catalogue for 15 minutes, and an import that leaves
// the old list in front of visitors is worse than no import at all.

var command = args.FirstOrDefault();
if (command is not "import-programs")
{
    Console.Error.WriteLine("""
        Usage:
          dotnet run --project backend/Aiaetar.Tools -- import-programs [--file <csv>] [--connection <string>] [--redis <string>] [--dry-run]

        import-programs reads the website's programme catalogue and creates or updates each program by its code, then
        clears the public catalogue cache so the site serves the new list immediately.
        A blank hours cell is stored as no hours at all: nothing is converted from weeks, and no figure is invented.
        """);
    return 2;
}

string? Option(string name)
{
    var at = Array.IndexOf(args, name);
    return at >= 0 && at + 1 < args.Length ? args[at + 1] : null;
}

var file = Option("--file") ?? Path.Combine(AppContext.BaseDirectory, "data", "programs-58.csv");
var connection = Option("--connection") ?? Environment.GetEnvironmentVariable("ConnectionStrings__Default");
var redisConnection = Option("--redis") ?? Environment.GetEnvironmentVariable("Redis__ConnectionString");
var dryRun = args.Contains("--dry-run");

if (!File.Exists(file))
{
    Console.Error.WriteLine($"No such file: {file}");
    return 2;
}

var import = ProgramImport.Parse(await File.ReadAllTextAsync(file));
if (import.Errors.Count > 0)
{
    Console.Error.WriteLine($"{import.Errors.Count} problem(s) in {file}:");
    foreach (var error in import.Errors)
        Console.Error.WriteLine($"  {error}");
    Console.Error.WriteLine("Nothing was written.");
    return 1;
}

// A dry run with no connection still checks the file: that is the useful half of it before a deploy.
if (string.IsNullOrWhiteSpace(connection))
{
    if (!dryRun)
    {
        Console.Error.WriteLine("No connection string. Pass --connection, or set ConnectionStrings__Default.");
        return 2;
    }
    Report(import);
    Console.WriteLine("  dry run: no connection string, so the database was not contacted and nothing was written.");
    return 0;
}

if (!dryRun && string.IsNullOrWhiteSpace(redisConnection))
{
    Console.Error.WriteLine("No Redis connection string. Pass --redis, or set Redis__ConnectionString.");
    Console.Error.WriteLine("The import clears the cached public catalogue when it finishes; without Redis it would leave the old list on the site.");
    return 2;
}

var options = new DbContextOptionsBuilder<AiaetarDbContext>().UseNpgsql(connection).Options;
await using var db = new AiaetarDbContext(options, new NoEncryption(), new SystemAudit());

IConnectionMultiplexer? redis = null;
IDistributedCache cache = new MemoryDistributedCache(Options.Create(new MemoryDistributedCacheOptions()));
if (!string.IsNullOrWhiteSpace(redisConnection))
{
    var redisOptions = ConfigurationOptions.Parse(redisConnection);
    redisOptions.AbortOnConnectFail = false;
    redis = await ConnectionMultiplexer.ConnectAsync(redisOptions);
    cache = new RedisCache(Options.Create(new RedisCacheOptions { ConnectionMultiplexerFactory = () => Task.FromResult(redis) }));
}

var summary = await new ProgramImportRunner(db, cache).RunAsync(import.Rows, DateTime.UtcNow, dryRun);

Report(import);
Console.WriteLine($"  programs: {import.Rows.Count}  ({(dryRun ? "would create" : "created")} {summary.Created}, {(dryRun ? "would update" : "updated")} {summary.Updated})");
Console.WriteLine(dryRun
    ? "  dry run: nothing was written and the cache was left alone."
    : "  public catalogue cache cleared for both languages.");
if (redis is not null)
    await redis.DisposeAsync();
return 0;

void Report(ProgramImportResult result)
{
    Console.WriteLine(file);
    Console.WriteLine($"  hours recorded: {result.WithHours}   hours not known: {result.WithoutHours}");
    Console.WriteLine($"  images the site serves: {result.WithImage}   left without an image: {result.Rows.Count - result.WithImage}");
    if (result.WithoutHours > 0)
        Console.WriteLine($"  no hours for: {string.Join(", ", result.Rows.Where(r => r.Hours is null).Select(r => r.Code))}");
}

// The import writes programs only. If it ever reaches a personal-data column it stops instead of storing plaintext.
internal sealed class NoEncryption : IFieldEncryptor
{
    public string Encrypt(string plaintext) => throw new InvalidOperationException("The tools do not write personal data.");
    public string Decrypt(string stored) => throw new InvalidOperationException("The tools do not read personal data.");
    public string Hash(string normalizedValue) => throw new InvalidOperationException("The tools do not write personal data.");
}

// An import is the system's own change: no person and no request, so the audit entry says exactly that.
internal sealed class SystemAudit : IAuditContext
{
    public Guid? ActorId => null;
    public string? IpAddress => null;
    public string? OperationId => null;
}
