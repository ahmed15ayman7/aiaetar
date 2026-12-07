using Aiaetar.Data.Auditing;
using Aiaetar.Data.Contexts;
using Aiaetar.Data.Security;
using Aiaetar.Services.Services.ProgramService;

using Microsoft.EntityFrameworkCore;

// One-off data tasks, run by hand against a database. Nothing here runs at startup, and nothing here is called by the
// API: these are the jobs that are not worth a screen, and they say what they will do before they do it.
//
//   import-programs   read the website's programme catalogue and create or update it
//
//   dotnet run --project backend/Aiaetar.Tools -- import-programs --dry-run
//   dotnet run --project backend/Aiaetar.Tools -- import-programs
//
// The file defaults to data/programs-58.csv next to the tool, and the connection comes from --connection or from
// ConnectionStrings__Default, the same variable the API reads.

var command = args.FirstOrDefault();
if (command is not "import-programs")
{
    Console.Error.WriteLine("""
        Usage:
          dotnet run --project backend/Aiaetar.Tools -- import-programs [--file <csv>] [--connection <string>] [--dry-run]

        import-programs reads the website's programme catalogue and creates or updates each program by its code.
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
    Console.WriteLine($"{file}");
    Console.WriteLine($"  programs: {import.Rows.Count}");
    Console.WriteLine($"  hours recorded: {import.WithHours}   hours not known: {import.WithoutHours}");
    Console.WriteLine($"  images the site serves: {import.WithImage}   left without an image: {import.Rows.Count - import.WithImage}");
    if (import.WithoutHours > 0)
        Console.WriteLine($"  no hours for: {string.Join(", ", import.Rows.Where(r => r.Hours is null).Select(r => r.Code))}");
    Console.WriteLine("  dry run: no connection string, so the database was not contacted and nothing was written.");
    return 0;
}

var options = new DbContextOptionsBuilder<AiaetarDbContext>().UseNpgsql(connection).Options;
await using var db = new AiaetarDbContext(options, new NoEncryption(), new SystemAudit());

var codes = import.Rows.Select(r => r.Code).ToList();
var existing = await db.Programs.Where(p => codes.Contains(p.Code)).ToDictionaryAsync(p => p.Code);

var now = DateTime.UtcNow;
var created = 0;
var updated = 0;
foreach (var row in import.Rows)
{
    if (existing.TryGetValue(row.Code, out var program))
    {
        ProgramImport.Apply(program, row, now);
        updated++;
    }
    else
    {
        db.Programs.Add(ProgramImport.ToProgram(row, now));
        created++;
    }
}

if (!dryRun)
    await db.SaveChangesAsync();

Console.WriteLine($"{file}");
Console.WriteLine($"  programs: {import.Rows.Count}  ({(dryRun ? "would create" : "created")} {created}, {(dryRun ? "would update" : "updated")} {updated})");
Console.WriteLine($"  hours recorded: {import.WithHours}   hours not known: {import.WithoutHours}");
Console.WriteLine($"  images the site serves: {import.WithImage}   left without an image: {import.Rows.Count - import.WithImage}");
if (import.WithoutHours > 0)
    Console.WriteLine($"  no hours for: {string.Join(", ", import.Rows.Where(r => r.Hours is null).Select(r => r.Code))}");
if (dryRun)
    Console.WriteLine("  dry run: nothing was written.");
return 0;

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
