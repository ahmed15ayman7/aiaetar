using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class EnrollmentConfigurations : IEntityTypeConfiguration<Enrollment>
{
    public void Configure(EntityTypeBuilder<Enrollment> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.PaymentStatus).HasConversion<string>().HasMaxLength(24);
        builder.Property(x => x.DiscountReason).HasMaxLength(500);
        builder.Property(x => x.PaymentRejectionReason).HasMaxLength(500);

        // A person is registered in a cohort once.
        builder.HasIndex(x => new { x.CohortId, x.PersonId }).IsUnique();

        // "مستني اعتمادك" and the payments list: by payment status, oldest receipt first.
        builder.HasIndex(x => new { x.PaymentStatus, x.ReceiptSubmittedAt });

        // A person's enrollments (their profile, and certificate eligibility).
        builder.HasIndex(x => x.PersonId);

        // The public receipt page finds the enrollment by its link token's hash (a 32-byte token: safe to index).
        builder.HasIndex(x => x.ReceiptLinkTokenHash).IsUnique();

        builder.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId).OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(x => x.Person)
            .WithMany()
            .HasForeignKey(x => x.PersonId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
