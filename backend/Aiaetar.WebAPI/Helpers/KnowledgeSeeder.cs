using Microsoft.EntityFrameworkCore;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Services.AssistantService;

namespace Aiaetar.WebAPI.Helpers;

// Real reference data, live database only: adds the catalogue questions that are missing, as drafts, and fills in an
// answer the catalogue now has where the stored one is still empty. Anything staff wrote is left alone, and a deleted
// question never comes back.
public static class KnowledgeSeeder
{
    public static async Task SeedAsync(AiaetarDbContext context, ILogger logger)
    {
        var entries = await context.KnowledgeEntries.IgnoreQueryFilters().Where(x => x.CatalogKey != null).ToListAsync();
        var existing = entries.Select(x => x.CatalogKey!).ToHashSet();

        // A catalogue answer written after its question was seeded fills only a still-empty answer: never one staff wrote.
        var answers = KnowledgeCatalog.All.Where(e => e.AnswerAr is not null).ToDictionary(e => e.Key, e => e.AnswerAr);
        var filled = 0;
        foreach (var entry in entries.Where(x => x.AnswerAr is null && answers.ContainsKey(x.CatalogKey!)))
        {
            entry.AnswerAr = answers[entry.CatalogKey!];
            filled++;
        }

        var missing = KnowledgeCatalog.All.Where(e => !existing.Contains(e.Key)).ToList();
        if (missing.Count == 0 && filled == 0)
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
        logger.LogInformation("Added {Count} assistant questions from the catalogue as drafts and filled {Filled} empty answers", missing.Count, filled);
    }
}
