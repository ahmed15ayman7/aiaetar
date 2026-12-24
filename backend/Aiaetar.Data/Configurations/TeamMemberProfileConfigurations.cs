using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class TeamMemberProfileConfigurations : IEntityTypeConfiguration<TeamMemberProfile>
{
    public void Configure(EntityTypeBuilder<TeamMemberProfile> builder)
    {
        builder.HasKey(x => x.Id);

        builder.Property(x => x.FullName).HasMaxLength(200);
        builder.Property(x => x.FullNameAr).HasMaxLength(200);
        builder.Property(x => x.Title).HasMaxLength(200);
        builder.Property(x => x.TitleAr).HasMaxLength(200);
        builder.Property(x => x.Bio).HasMaxLength(4000);
        builder.Property(x => x.BioAr).HasMaxLength(4000);

        // The public block: published entries in display order.
        builder.HasIndex(x => new { x.DeletedAt, x.IsPublished, x.DisplayOrder });

        // The photo guard: a photo is served only while a published entry points at it.
        builder.HasIndex(x => x.PhotoFileId);
    }
}
