using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class KnowledgeEntryConfigurations : IEntityTypeConfiguration<KnowledgeEntry>
{
    public void Configure(EntityTypeBuilder<KnowledgeEntry> builder)
    {
        builder.ToTable("KnowledgeEntries");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.CatalogKey).HasMaxLength(32);
        builder.Property(x => x.Audience).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Source).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Tool).HasMaxLength(32);
        builder.Property(x => x.QuestionAr).HasMaxLength(300);
        builder.Property(x => x.QuestionEn).HasMaxLength(300);
        builder.Property(x => x.Variants).HasMaxLength(2000);
        builder.Property(x => x.AnswerAr).HasMaxLength(2000);
        builder.Property(x => x.AnswerEn).HasMaxLength(2000);
        builder.Property(x => x.Permission).HasMaxLength(64);
        builder.HasIndex(x => x.CatalogKey).IsUnique().HasFilter("\"CatalogKey\" IS NOT NULL");
        // The screen is read by audience, then by status.
        builder.HasIndex(x => new { x.Audience, x.Status });
    }
}
