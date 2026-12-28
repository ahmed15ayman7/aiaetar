using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class FacilityManualConfigurations : IEntityTypeConfiguration<FacilityManual>
{
    public void Configure(EntityTypeBuilder<FacilityManual> builder)
    {
        builder.ToTable("FacilityManuals");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Failure).HasConversion<string>().HasMaxLength(16);
        builder.HasIndex(x => new { x.FacilityId, x.Status });
        // The reading job looks for due manuals every few seconds.
        builder.HasIndex(x => new { x.Status, x.NextAttemptAt });

        // shortcut: purging a facility drops its manual and pages but leaves the PDF's bytes in storage, as other
        // records' files are left; sweep the bucket if purges become common.
        builder.HasOne<Facility>().WithMany().HasForeignKey(x => x.FacilityId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<StoredFile>().WithMany().HasForeignKey(x => x.FileId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class FacilityManualPageConfigurations : IEntityTypeConfiguration<FacilityManualPage>
{
    public void Configure(EntityTypeBuilder<FacilityManualPage> builder)
    {
        builder.ToTable("FacilityManualPages");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.ManualId, x.Number }).IsUnique();
        builder.HasOne<FacilityManual>().WithMany().HasForeignKey(x => x.ManualId).OnDelete(DeleteBehavior.Cascade);
    }
}
