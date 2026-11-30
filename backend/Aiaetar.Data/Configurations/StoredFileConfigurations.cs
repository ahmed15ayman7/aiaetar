using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class StoredFileConfigurations : IEntityTypeConfiguration<StoredFile>
{
    public void Configure(EntityTypeBuilder<StoredFile> builder)
    {
        builder.ToTable("Files");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Bucket).HasConversion<string>().HasMaxLength(16);
        builder.HasIndex(x => new { x.Bucket, x.Key }).IsUnique();
        builder.HasIndex(x => x.Sha256);
    }
}
