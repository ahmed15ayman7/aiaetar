using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class TrainerProfileConfigurations : IEntityTypeConfiguration<TrainerProfile>
{
    public void Configure(EntityTypeBuilder<TrainerProfile> builder)
    {
        builder.HasKey(x => x.Id);

        builder.Property(x => x.FullName).HasMaxLength(200);
        builder.Property(x => x.FullNameAr).HasMaxLength(200);
        builder.Property(x => x.Title).HasMaxLength(200);
        builder.Property(x => x.TitleAr).HasMaxLength(200);
        builder.Property(x => x.Bio).HasMaxLength(4000);
        builder.Property(x => x.BioAr).HasMaxLength(4000);

        // The public page: published profiles in display order.
        builder.HasIndex(x => new { x.DeletedAt, x.IsPublished, x.DisplayOrder });

        // The photo guard: a photo is served only while a published profile points at it.
        builder.HasIndex(x => x.PhotoFileId);
    }
}
