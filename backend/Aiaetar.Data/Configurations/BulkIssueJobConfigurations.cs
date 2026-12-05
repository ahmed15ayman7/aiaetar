using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class BulkIssueJobConfigurations : IEntityTypeConfiguration<BulkIssueJob>
{
    public void Configure(EntityTypeBuilder<BulkIssueJob> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Fields).AsJson();

        // The job picks the oldest queued upload; the list shows the newest first.
        builder.HasIndex(x => new { x.Status, x.ConfirmedAt });
        builder.HasIndex(x => x.CreatedAt);

        builder.HasOne(x => x.Cohort).WithMany().HasForeignKey(x => x.CohortId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Template).WithMany().HasForeignKey(x => x.TemplateId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<StoredFile>().WithMany().HasForeignKey(x => x.FileId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<User>().WithMany().HasForeignKey(x => x.CreatedById).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<User>().WithMany().HasForeignKey(x => x.ConfirmedById).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(x => x.Rows).WithOne().HasForeignKey(x => x.JobId).OnDelete(DeleteBehavior.Cascade);
    }
}
