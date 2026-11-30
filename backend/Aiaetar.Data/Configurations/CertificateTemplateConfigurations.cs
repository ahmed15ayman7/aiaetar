using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class CertificateTemplateConfigurations : IEntityTypeConfiguration<CertificateTemplate>
{
    public void Configure(EntityTypeBuilder<CertificateTemplate> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Ignore(x => x.Code);
        builder.Property(x => x.Name).HasMaxLength(200);
        builder.Property(x => x.NameAr).HasMaxLength(200);
        builder.Property(x => x.HolderKind).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Fields).AsJson();
        builder.Property(x => x.Intro).HasMaxLength(1000);
        builder.Property(x => x.Lead).HasMaxLength(1000);
        builder.Property(x => x.Subject).HasMaxLength(1000);
        builder.Property(x => x.Tail).HasMaxLength(2000);
        builder.HasIndex(x => x.TypeCode).IsUnique();
    }
}
