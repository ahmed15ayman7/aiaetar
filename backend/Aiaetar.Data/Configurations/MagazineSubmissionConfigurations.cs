using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class MagazineSubmissionConfigurations : IEntityTypeConfiguration<MagazineSubmission>
{
    public void Configure(EntityTypeBuilder<MagazineSubmission> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(24);
        builder.Property(x => x.TrackingNumber).HasMaxLength(24);
        builder.Property(x => x.FullName).HasMaxLength(200);
        builder.Property(x => x.Email).HasMaxLength(200);
        builder.Property(x => x.Title).HasMaxLength(300);
        builder.Property(x => x.Summary).HasMaxLength(2000);
        builder.Property(x => x.AccessTokenHash).HasMaxLength(64);
        builder.Property(x => x.DecisionNote).HasMaxLength(1000);

        builder.HasIndex(x => x.TrackingNumber).IsUnique();
        builder.HasIndex(x => x.AccessTokenHash).IsUnique();
        builder.HasIndex(x => new { x.Status, x.CreatedAt });
        builder.HasIndex(x => x.Email);

        builder.HasMany(x => x.Versions).WithOne(x => x.Submission).HasForeignKey(x => x.SubmissionId).OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(x => x.Events).WithOne(x => x.Submission).HasForeignKey(x => x.SubmissionId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class MagazineSubscriberConfigurations : IEntityTypeConfiguration<MagazineSubscriber>
{
    public void Configure(EntityTypeBuilder<MagazineSubscriber> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Email).HasMaxLength(200);
        builder.Property(x => x.EmailHash).HasMaxLength(64);
        builder.Property(x => x.ConfirmTokenHash).HasMaxLength(64);
        builder.Property(x => x.UnsubscribeTokenHash).HasMaxLength(64);
        builder.HasIndex(x => x.EmailHash).IsUnique();
        builder.HasIndex(x => new { x.ConfirmedAt, x.UnsubscribedAt });
    }
}

public class MagazineMetricConfigurations : IEntityTypeConfiguration<MagazineMetric>
{
    public void Configure(EntityTypeBuilder<MagazineMetric> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Kind).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Subject).HasMaxLength(60);
        builder.HasIndex(x => new { x.Subject, x.Kind, x.Day }).IsUnique();
    }
}
