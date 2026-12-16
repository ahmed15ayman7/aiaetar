using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class CertificateConfigurations : IEntityTypeConfiguration<Certificate>
{
    public void Configure(EntityTypeBuilder<Certificate> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.SuspensionReason).HasConversion<string>().HasMaxLength(48);
        builder.Property(x => x.RevocationReason).HasConversion<string>().HasMaxLength(48);

        // Null until approval; unique once set.
        builder.HasIndex(x => x.Serial).IsUnique();
        builder.HasIndex(x => x.VerifyCode).IsUnique();

        // The certificates list (newest first, by status) and "expiring soon".
        builder.HasIndex(x => new { x.Status, x.IssuedAt });
        builder.HasIndex(x => x.ExpiresAt);
        builder.HasIndex(x => x.PersonId);
        builder.HasIndex(x => new { x.EnrollmentId, x.TemplateId });

        builder.HasOne(x => x.Template).WithMany().HasForeignKey(x => x.TemplateId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Person).WithMany().HasForeignKey(x => x.PersonId).OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(x => x.FacilityId);
        builder.HasOne(x => x.Facility).WithMany().HasForeignKey(x => x.FacilityId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Enrollment).WithMany().HasForeignKey(x => x.EnrollmentId).OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(x => x.Versions).WithOne(x => x.Certificate).HasForeignKey(x => x.CertificateId).OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(x => x.Events).WithOne(x => x.Certificate).HasForeignKey(x => x.CertificateId).OnDelete(DeleteBehavior.Cascade);
    }
}
