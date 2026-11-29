using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class PersonRoleConfigurations : IEntityTypeConfiguration<PersonRole>
{
    public void Configure(EntityTypeBuilder<PersonRole> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Role).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Specialty).HasMaxLength(200);
        builder.Property(x => x.SpecialtyAr).HasMaxLength(200);
        builder.Property(x => x.Bio).HasMaxLength(2000);
        builder.Property(x => x.BioAr).HasMaxLength(2000);

        // A person holds each role once; the role filter reads this index.
        builder.HasIndex(x => new { x.PersonId, x.Role }).IsUnique();
        builder.HasIndex(x => x.Role);
    }
}
