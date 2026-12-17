using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class ApiKeyConfigurations : IEntityTypeConfiguration<ApiKey>
{
    public void Configure(EntityTypeBuilder<ApiKey> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Label).HasMaxLength(120);
        builder.Property(x => x.Prefix).HasMaxLength(24);
        builder.Property(x => x.SecretHash).HasMaxLength(64);

        // A presented key is found by its prefix, and no two keys may share one: the lookup must land on exactly the
        // row the hash is then checked against.
        builder.HasIndex(x => x.Prefix).IsUnique();
        builder.HasIndex(x => new { x.ApiClientId, x.CreatedAt });
    }
}
