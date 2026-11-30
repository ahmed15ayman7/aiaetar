using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class VerificationAttemptConfigurations : IEntityTypeConfiguration<VerificationAttempt>
{
    public void Configure(EntityTypeBuilder<VerificationAttempt> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Method).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Result).HasConversion<string>().HasMaxLength(16);

        // The log, newest first, optionally by result; and a certificate's own checks.
        builder.HasIndex(x => x.At);
        builder.HasIndex(x => new { x.Result, x.At });
        builder.HasIndex(x => x.CertificateId);

        // A log row outlives nothing it points to: certificates are never deleted, but don't let it block one.
        builder.HasOne<Certificate>().WithMany().HasForeignKey(x => x.CertificateId).OnDelete(DeleteBehavior.SetNull);
    }
}
