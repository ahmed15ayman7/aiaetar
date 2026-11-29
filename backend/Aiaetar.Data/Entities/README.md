# Entities

Empty until the first feature (Identity). Conventions every entity follows (see `../../CLAUDE.md` and `../../.claude/templates/layers/T1-entity.md`):

- **Key:** `public Guid Id { get; set; } = Guid.CreateVersion7();` UUID v7 sorts by time and doesn't expose row counts on public endpoints such as verification.
- **Required scalars use `required`** on every entity (scaffold edge case 8). Never mix `required` with implicitly non-null, uninitialized properties.
- **Bilingual text:** `Name` (English, default) + `NameAr` (nullable). AutoMapper is not used (see `docs/backend/scaffold-plan.md`). The service's mapping resolves the pair to one DTO field by `CultureInfo.CurrentUICulture`.
- **Timestamps:** `CreatedAt`/`UpdatedAt` in UTC. `DeletedAt` only on soft-deleted entities (P2). `[ConcurrencyCheck] byte[] RowVersion` only on entities written under contention (certificate status, payment confirmation).
- **Relationships, indexes, delete behavior:** only in `Configurations/<Entity>Configurations.cs`. Never use `[ForeignKey]`/`[Index]` attributes.
- **Seed data:** the same change adds `Seed<Entity>Async` to `Aiaetar.WebAPI/Helpers/MockDataSeeder.cs` (normal + edge cases, Development only).
