using Aiaetar.Data.Contexts;
using Aiaetar.Services.Services.ProgramService;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Distributed;

namespace Aiaetar.Tools;

// The import itself, apart from the command line, so it can be run against a test database: create or update each
// program by its code, then clear the website's cached catalogue. The clearing is not optional: the catalogue is
// cached for 15 minutes, and an import that leaves the site serving the old list is worse than no import.
public sealed record ProgramImportSummary(int Created, int Updated, int WithHours, int WithoutHours, int WithImage);

public sealed class ProgramImportRunner(AiaetarDbContext db, IDistributedCache cache)
{
    public async Task<ProgramImportSummary> RunAsync(IReadOnlyList<ProgramImportRow> rows, DateTime now, bool dryRun = false)
    {
        var codes = rows.Select(r => r.Code).ToList();
        var existing = await db.Programs.Where(p => codes.Contains(p.Code)).ToDictionaryAsync(p => p.Code);

        var created = 0;
        var updated = 0;
        foreach (var row in rows)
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
        {
            await db.SaveChangesAsync();
            await ProgramService.InvalidatePublicCatalogAsync(cache);
        }

        return new ProgramImportSummary(
            created,
            updated,
            rows.Count(r => r.Hours is not null),
            rows.Count(r => r.Hours is null),
            rows.Count(r => r.ImagePath is not null));
    }
}
