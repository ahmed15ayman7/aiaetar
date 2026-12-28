using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class CohortConfigurations : IEntityTypeConfiguration<Cohort>
{
    public void Configure(EntityTypeBuilder<Cohort> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Type).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Location).HasMaxLength(200);
        builder.Property(x => x.LocationAr).HasMaxLength(200);
        builder.Property(x => x.FacilityName).HasMaxLength(200);
        builder.Property(x => x.FacilityNameAr).HasMaxLength(200);
        builder.Property(x => x.ContractPaymentRef).HasMaxLength(64);

        builder.Property(x => x.ContractReceiptRef).HasMaxLength(64);
        builder.Property(x => x.ContractReceiptRejection).HasMaxLength(500);
        builder.HasOne(x => x.Facility).WithMany().HasForeignKey(x => x.FacilityId).OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => x.Code).IsUnique().HasFilter("\"DeletedAt\" IS NULL");

        // The cohorts list: soonest start first, filtered by status, type or program.
        builder.HasIndex(x => new { x.Status, x.StartDate });
        builder.HasIndex(x => new { x.ProgramId, x.StartDate });
        builder.HasIndex(x => new { x.Type, x.StartDate });

        builder.HasMany(x => x.Trainers)
            .WithOne(x => x.Cohort)
            .HasForeignKey(x => x.CohortId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(x => x.Enrollments)
            .WithOne(x => x.Cohort)
            .HasForeignKey(x => x.CohortId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
