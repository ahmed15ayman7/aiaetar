using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class BulkIssueRowConfigurations : IEntityTypeConfiguration<BulkIssueRow>
{
    public void Configure(EntityTypeBuilder<BulkIssueRow> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Problems).AsJson();
        builder.Property(x => x.ProblemsAr).AsJson();
        builder.HasIndex(x => new { x.JobId, x.RowNumber }).IsUnique();

        builder.HasOne<Person>().WithMany().HasForeignKey(x => x.PersonId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Certificate>().WithMany().HasForeignKey(x => x.CertificateId).OnDelete(DeleteBehavior.Restrict);
    }
}
