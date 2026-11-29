using Aiaetar.Data.Contexts;

namespace Aiaetar.WebAPI.Helpers;

// Development-only sample data (CLAUDE.md "Development Data Seeding"). Called only from Program.cs's
// IsDevelopment() block, after Database.Migrate(). Each entity adds an idempotent Seed<Entity>Async here,
// covering a normal case, at least one edge case, and enough rows to page through.
public static class MockDataSeeder
{
    public static Task SeedAsync(AiaetarDbContext context)
    {
        _ = context; // No entities yet: the first feature (Identity) adds the first seed method.
        return Task.CompletedTask;
    }
}
