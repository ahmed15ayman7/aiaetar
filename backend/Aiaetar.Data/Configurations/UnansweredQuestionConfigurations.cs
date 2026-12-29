using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class UnansweredQuestionConfigurations : IEntityTypeConfiguration<UnansweredQuestion>
{
    public void Configure(EntityTypeBuilder<UnansweredQuestion> builder)
    {
        builder.ToTable("UnansweredQuestions");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Question).HasMaxLength(300);
        builder.Property(x => x.Key).HasMaxLength(340);
        builder.HasOne<Facility>().WithMany().HasForeignKey(x => x.FacilityId).OnDelete(DeleteBehavior.Cascade);
        // The upsert's conflict target, and one row per question.
        builder.HasIndex(x => x.Key).IsUnique();
        // The screen lists the most asked first.
        builder.HasIndex(x => new { x.Count, x.LastAskedAt });
    }
}
