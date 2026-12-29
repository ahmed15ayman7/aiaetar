using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class HoldingConfigurations : IEntityTypeConfiguration<Holding>
{
    public void Configure(EntityTypeBuilder<Holding> builder)
    {
        builder.ToTable("Holdings");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Name).HasMaxLength(200);
        builder.Property(x => x.NameAr).HasMaxLength(200);
        builder.HasIndex(x => x.Name);
    }
}

public class FacilityDepartmentConfigurations : IEntityTypeConfiguration<FacilityDepartment>
{
    public void Configure(EntityTypeBuilder<FacilityDepartment> builder)
    {
        builder.ToTable("FacilityDepartments");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Name).HasMaxLength(120);
        builder.Property(x => x.NameAr).HasMaxLength(120);
        builder.HasIndex(x => new { x.FacilityId, x.Name }).IsUnique();
        builder.HasOne(x => x.Facility).WithMany().HasForeignKey(x => x.FacilityId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class FacilityRequestConfigurations : IEntityTypeConfiguration<FacilityRequest>
{
    public void Configure(EntityTypeBuilder<FacilityRequest> builder)
    {
        builder.ToTable("FacilityRequests");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Kind).HasConversion<string>().HasMaxLength(24);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Title).HasMaxLength(200);
        builder.Property(x => x.Details).HasMaxLength(2000);
        builder.Property(x => x.Reply).HasMaxLength(2000);
        builder.HasIndex(x => x.Number).IsUnique();
        // The facility's own list, and the institute's list by status.
        builder.HasIndex(x => new { x.FacilityId, x.CreatedAt });
        builder.HasIndex(x => new { x.Status, x.CreatedAt });
        builder.HasOne(x => x.Facility).WithMany().HasForeignKey(x => x.FacilityId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class FacilityActivityConfigurations : IEntityTypeConfiguration<FacilityActivity>
{
    public void Configure(EntityTypeBuilder<FacilityActivity> builder)
    {
        builder.ToTable("FacilityActivities");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.ActorName).HasMaxLength(200);
        builder.Property(x => x.ActorNameAr).HasMaxLength(200);
        builder.Property(x => x.ActorRole).HasConversion<string>().HasMaxLength(24);
        builder.Property(x => x.Type).HasMaxLength(48);
        builder.Property(x => x.Subject).HasMaxLength(200);
        builder.HasIndex(x => new { x.FacilityId, x.At });
        builder.HasOne(x => x.Facility).WithMany().HasForeignKey(x => x.FacilityId).OnDelete(DeleteBehavior.Cascade);
    }
}
