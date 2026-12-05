using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class BadgeConfigurations : IEntityTypeConfiguration<Badge>
{
    public void Configure(EntityTypeBuilder<Badge> builder)
    {
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Type).HasConversion<string>().HasMaxLength(24);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
        builder.Property(x => x.Scope).HasMaxLength(500);
        builder.Property(x => x.ScopeAr).HasMaxLength(500);
        builder.Property(x => x.SuspensionReason).HasMaxLength(500);
        builder.Property(x => x.WithdrawalReason).HasMaxLength(500);

        builder.HasIndex(x => x.Number).IsUnique();
        builder.HasIndex(x => x.VerifyCode).IsUnique();
        builder.HasIndex(x => new { x.FacilityId, x.Status });
        builder.HasIndex(x => new { x.Status, x.ExpiresAt });

        builder.HasOne(x => x.Facility).WithMany().HasForeignKey(x => x.FacilityId).OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(x => x.Conditions)
            .WithOne(x => x.Badge)
            .HasForeignKey(x => x.BadgeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class BadgeConditionConfigurations : IEntityTypeConfiguration<BadgeCondition>
{
    public void Configure(EntityTypeBuilder<BadgeCondition> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Title).HasMaxLength(400);
        builder.Property(x => x.TitleAr).HasMaxLength(400);
        builder.HasIndex(x => new { x.BadgeId, x.Position }).IsUnique();
    }
}

public class BadgeSerialCounterConfigurations : IEntityTypeConfiguration<BadgeSerialCounter>
{
    public void Configure(EntityTypeBuilder<BadgeSerialCounter> builder)
    {
        builder.HasKey(x => new { x.Standard, x.Year });
    }
}
