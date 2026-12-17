using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class PersonConfigurations : IEntityTypeConfiguration<Person>
{
    public void Configure(EntityTypeBuilder<Person> builder)
    {
        builder.HasKey(x => x.Id);

        builder.Property(x => x.FullName).HasMaxLength(200);
        builder.Property(x => x.FullNameAr).HasMaxLength(200);
        builder.Property(x => x.IdDocumentType).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.IdNumber).HasMaxLength(200);   // ciphertext
        builder.Property(x => x.IdNumberHash).HasMaxLength(64);
        builder.Property(x => x.Gender).HasConversion<string>().HasMaxLength(8);
        builder.Property(x => x.Phone).HasMaxLength(200);      // ciphertext
        builder.Property(x => x.PhoneHash).HasMaxLength(64);
        builder.Property(x => x.SearchText).HasMaxLength(800);

        // One person per ID document — the database guarantees what the service checks.
        builder.HasIndex(x => x.IdNumberHash).IsUnique().HasFilter("\"DeletedAt\" IS NULL");
        builder.HasIndex(x => x.PhoneHash);

        // List screen: live people alphabetically, filtered by nationality.
        builder.HasIndex(x => new { x.DeletedAt, x.FullName });
        builder.HasIndex(x => new { x.Nationality, x.DeletedAt });

        builder.HasMany(x => x.Roles)
            .WithOne(x => x.Person)
            .HasForeignKey(x => x.PersonId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
