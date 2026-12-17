using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class ApiClientConfigurations : IEntityTypeConfiguration<ApiClient>
{
    public void Configure(EntityTypeBuilder<ApiClient> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Name).HasMaxLength(120);
        builder.Property(x => x.NameAr).HasMaxLength(120);
        builder.Property(x => x.ContactEmail).HasMaxLength(200);
        builder.Property(x => x.Notes).HasMaxLength(1000);

        // The admin list is a short list read whole; the name is how a person looks one up.
        builder.HasIndex(x => x.Name);
        builder.HasIndex(x => x.IsActive);
    }
}
