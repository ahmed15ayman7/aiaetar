using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class FacilityConfigurations : IEntityTypeConfiguration<Facility>
{
    public void Configure(EntityTypeBuilder<Facility> builder)
    {
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Name).HasMaxLength(200);
        builder.Property(x => x.NameAr).HasMaxLength(200);
        builder.Property(x => x.Activity).HasMaxLength(200);
        builder.Property(x => x.ActivityAr).HasMaxLength(200);
        builder.Property(x => x.Sites).HasMaxLength(500);
        builder.Property(x => x.SitesAr).HasMaxLength(500);
        builder.Property(x => x.Address).HasMaxLength(300);
        builder.Property(x => x.AddressAr).HasMaxLength(300);
        builder.Property(x => x.SearchText).HasMaxLength(1000);
        builder.Property(x => x.PortalRoleSections).AsJson();

        // One facility per commercial register; unregistered facilities (null) are not compared.
        builder.HasIndex(x => x.CommercialRegister).IsUnique().HasFilter("\"CommercialRegister\" IS NOT NULL AND \"DeletedAt\" IS NULL");

        builder.HasOne(x => x.Holding).WithMany().HasForeignKey(x => x.HoldingId).OnDelete(DeleteBehavior.Restrict);

        // The registry list: live facilities by name.
        builder.HasIndex(x => new { x.DeletedAt, x.Name });
    }
}
