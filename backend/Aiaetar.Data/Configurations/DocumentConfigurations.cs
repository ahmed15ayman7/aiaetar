using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class DocumentConfigurations : IEntityTypeConfiguration<Document>
{
    public void Configure(EntityTypeBuilder<Document> builder)
    {
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Kind).HasConversion<string>().HasMaxLength(32);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
        builder.Property(x => x.HolderName).HasMaxLength(200);
        builder.Property(x => x.HolderNameAr).HasMaxLength(200);
        builder.Property(x => x.Title).HasMaxLength(200);
        builder.Property(x => x.TitleAr).HasMaxLength(200);
        builder.Property(x => x.Summary).HasMaxLength(4000);
        builder.Property(x => x.SummaryAr).HasMaxLength(4000);
        builder.Property(x => x.WithdrawalReason).HasMaxLength(500);

        builder.HasIndex(x => x.Number).IsUnique();
        builder.HasIndex(x => x.VerifyCode).IsUnique();
        builder.HasIndex(x => new { x.Kind, x.Status });
        builder.HasIndex(x => x.HolderPersonId);
        builder.HasIndex(x => x.HolderFacilityId);
        builder.HasIndex(x => new { x.Status, x.IssuedAt });
    }
}

public class DocumentSerialCounterConfigurations : IEntityTypeConfiguration<DocumentSerialCounter>
{
    public void Configure(EntityTypeBuilder<DocumentSerialCounter> builder)
    {
        builder.HasKey(x => new { x.Kind, x.Year });
        builder.Property(x => x.Kind).HasMaxLength(8);
    }
}
