using Aiaetar.Data.Auditing;
using Aiaetar.Data.Contexts;
using Aiaetar.Data.Security;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Tools;

using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

// The import writes the website's catalogue, and the website serves that catalogue from a 15-minute cache. An import
// that writes the rows and leaves the cache alone shows every visitor the old list for a quarter of an hour, which is
// exactly the moment nobody can explain. So the cache clearing is part of the import, and this is the test that says so.
public class ProgramImportCacheTests
{
    private const string Header =
        "code,catalogue_category,site_category,title_en,title_ar,description_en,description_ar,hours,delivery,level,image";

    private static string Csv(params string[] rows) => string.Join('\n', [Header, .. rows]);

    private static string Row(string code, string hours = "", string level = "", string image = "") =>
        $"{code},Diploma,Diploma,A programme,برنامج,An English description.,وصف عربي.,{hours},Onsite,{level},{image}";

    [Fact]
    public async Task An_import_clears_both_cached_catalogues()
    {
        await using var sandbox = await Sandbox.CreateAsync();
        var db = sandbox.Db;
        var cache = sandbox.Cache;
        var import = ProgramImport.Parse(Csv(Row("PRG-TST-001", hours: "120"), Row("PRG-TST-002")));
        import.Errors.Should().BeEmpty();

        var summary = await new ProgramImportRunner(db, cache).RunAsync(import.Rows, DateTime.UtcNow);

        summary.Created.Should().Be(2);
        summary.Updated.Should().Be(0);
        cache.Removed.Should().BeEquivalentTo(
            new[] { ProgramService.PublicCatalogKey("ar"), ProgramService.PublicCatalogKey("en") },
            "the site caches the catalogue per language and both copies are now stale");
        cache.Contains(ProgramService.PublicCatalogKey("ar")).Should().BeFalse();
        cache.Contains(ProgramService.PublicCatalogKey("en")).Should().BeFalse();

        var written = await db.Programs.AsNoTracking().OrderBy(p => p.Code).ToListAsync();
        written.Should().HaveCount(2);
        written[0].Hours.Should().Be(120);
        written[1].Hours.Should().BeNull("a blank hours cell is stored as nothing, never as a figure");
        summary.WithHours.Should().Be(1);
        summary.WithoutHours.Should().Be(1);
    }

    [Fact]
    public async Task A_dry_run_writes_nothing_and_leaves_the_cache_alone()
    {
        await using var sandbox = await Sandbox.CreateAsync();
        var db = sandbox.Db;
        var cache = sandbox.Cache;
        var import = ProgramImport.Parse(Csv(Row("PRG-TST-001", hours: "120")));

        var summary = await new ProgramImportRunner(db, cache).RunAsync(import.Rows, DateTime.UtcNow, dryRun: true);

        summary.Created.Should().Be(1, "the summary still says what a real run would do");
        (await db.Programs.CountAsync()).Should().Be(0);
        cache.Removed.Should().BeEmpty("nothing changed, so the cached list is still correct");
        cache.Contains(ProgramService.PublicCatalogKey("ar")).Should().BeTrue();
        cache.Contains(ProgramService.PublicCatalogKey("en")).Should().BeTrue();
    }

    [Fact]
    public async Task A_second_run_updates_by_code_and_clears_the_cache_again()
    {
        await using var sandbox = await Sandbox.CreateAsync();
        var db = sandbox.Db;
        var cache = sandbox.Cache;
        var first = ProgramImport.Parse(Csv(Row("PRG-TST-001", hours: "120"), Row("PRG-TST-002")));
        await new ProgramImportRunner(db, cache).RunAsync(first.Rows, DateTime.UtcNow);
        cache.Removed.Clear();

        // The client sends hours for the program that had none, so the same code arrives with a figure this time.
        var second = ProgramImport.Parse(Csv(Row("PRG-TST-001", hours: "120"), Row("PRG-TST-002", hours: "60")));
        var summary = await new ProgramImportRunner(db, cache).RunAsync(second.Rows, DateTime.UtcNow);

        summary.Created.Should().Be(0);
        summary.Updated.Should().Be(2);
        (await db.Programs.CountAsync()).Should().Be(2, "a code that already exists is updated, never duplicated");
        (await db.Programs.SingleAsync(p => p.Code == "PRG-TST-002")).Hours.Should().Be(60);
        cache.Removed.Should().BeEquivalentTo(
            ProgramService.PublicCatalogKey("ar"), ProgramService.PublicCatalogKey("en"));
    }

    [Fact]
    public async Task The_real_catalogue_imports_and_clears_the_cache()
    {
        await using var sandbox = await Sandbox.CreateAsync();
        var db = sandbox.Db;
        var cache = sandbox.Cache;
        var import = ProgramImport.Parse(await File.ReadAllTextAsync(CatalogueFile(), TestContext.Current.CancellationToken));
        import.Errors.Should().BeEmpty();

        var summary = await new ProgramImportRunner(db, cache).RunAsync(import.Rows, DateTime.UtcNow);

        summary.Created.Should().Be(58);
        cache.Removed.Should().BeEquivalentTo(
            ProgramService.PublicCatalogKey("ar"), ProgramService.PublicCatalogKey("en"));
        (await db.Programs.CountAsync(p => p.Hours == null)).Should().Be(50, "50 of the 58 have no hours yet");
        (await db.Programs.CountAsync(p => p.Hours != null)).Should().Be(8);
    }

    private static string CatalogueFile()
    {
        for (var dir = new DirectoryInfo(AppContext.BaseDirectory); dir is not null; dir = dir.Parent)
        {
            var candidate = Path.Combine(dir.FullName, "Aiaetar.Tools", "data", "programs-58.csv");
            if (File.Exists(candidate))
                return candidate;
        }
        throw new FileNotFoundException("programs-58.csv was not found above the test binary.");
    }

    // A real context over an in-memory database, plus a cache that remembers what it was asked to forget.
    private sealed class Sandbox : IAsyncDisposable
    {
        private readonly SqliteConnection _connection;

        private Sandbox(SqliteConnection connection, AiaetarDbContext db, RecordingCache cache)
        {
            _connection = connection;
            Db = db;
            Cache = cache;
        }

        public AiaetarDbContext Db { get; }
        public RecordingCache Cache { get; }

        public static async Task<Sandbox> CreateAsync()
        {
            var connection = new SqliteConnection("DataSource=:memory:");
            await connection.OpenAsync();

            var db = new AiaetarDbContext(
                new DbContextOptionsBuilder<AiaetarDbContext>().UseSqlite(connection).Options,
                new PlainText(),
                new NoAudit());
            await db.Database.EnsureCreatedAsync();

            // What the site left behind after its last visit: both languages, cached.
            var cache = new RecordingCache();
            await cache.SetStringAsync(ProgramService.PublicCatalogKey("ar"), "old arabic list");
            await cache.SetStringAsync(ProgramService.PublicCatalogKey("en"), "old english list");
            cache.Removed.Clear();

            return new Sandbox(connection, db, cache);
        }

        public async ValueTask DisposeAsync()
        {
            await Db.DisposeAsync();
            await _connection.DisposeAsync();
        }
    }

    // Records what the import asked the cache to forget, and answers what is still cached.
    private sealed class RecordingCache : IDistributedCache
    {
        private readonly MemoryDistributedCache _inner = new(Options.Create(new MemoryDistributedCacheOptions()));

        public List<string> Removed { get; } = [];

        public bool Contains(string key) => _inner.Get(key) is not null;

        public byte[]? Get(string key) => _inner.Get(key);
        public Task<byte[]?> GetAsync(string key, CancellationToken token = default) => _inner.GetAsync(key, token);
        public void Set(string key, byte[] value, DistributedCacheEntryOptions options) => _inner.Set(key, value, options);
        public Task SetAsync(string key, byte[] value, DistributedCacheEntryOptions options, CancellationToken token = default) =>
            _inner.SetAsync(key, value, options, token);
        public void Refresh(string key) => _inner.Refresh(key);
        public Task RefreshAsync(string key, CancellationToken token = default) => _inner.RefreshAsync(key, token);

        public void Remove(string key)
        {
            Removed.Add(key);
            _inner.Remove(key);
        }

        public Task RemoveAsync(string key, CancellationToken token = default)
        {
            Removed.Add(key);
            return _inner.RemoveAsync(key, token);
        }
    }

    private sealed class PlainText : IFieldEncryptor
    {
        public string Encrypt(string plaintext) => plaintext;
        public string Decrypt(string stored) => stored;
        public string Hash(string normalizedValue) => normalizedValue;
    }

    private sealed class NoAudit : IAuditContext
    {
        public Guid? ActorId => null;
        public string? IpAddress => null;
        public string? OperationId => null;
    }
}
