using Microsoft.EntityFrameworkCore;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Services.AssistantService;

namespace Aiaetar.WebAPI.Helpers;

// Real reference data, live database only: adds the catalogue questions that are missing, as drafts. An entry staff
// edited or deleted is left alone, so a deleted question never comes back.
public static class KnowledgeSeeder
{
    public static async Task SeedAsync(AiaetarDbContext context, ILogger logger)
    {
        var existing = (await context.KnowledgeEntries.IgnoreQueryFilters()
            .Where(x => x.CatalogKey != null).Select(x => x.CatalogKey!).ToListAsync()).ToHashSet();
        var missing = KnowledgeCatalog.All.Where(e => !existing.Contains(e.Key)).ToList();
        if (missing.Count == 0)
            return;

        context.KnowledgeEntries.AddRange(missing.Select(e => new KnowledgeEntry
        {
            CatalogKey = e.Key,
            Audience = e.Audience,
            Source = e.Source,
            Tool = e.Tool,
            QuestionAr = e.QuestionAr,
            AnswerAr = e.AnswerAr,
            Permission = e.Permission,
            Status = KnowledgeStatus.Draft,
        }));
        await context.SaveChangesAsync();
        logger.LogInformation("Added {Count} assistant questions from the catalogue as drafts", missing.Count);
    }
}
