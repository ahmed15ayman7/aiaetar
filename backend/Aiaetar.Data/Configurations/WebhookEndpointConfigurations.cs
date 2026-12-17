using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class WebhookEndpointConfigurations : IEntityTypeConfiguration<WebhookEndpoint>
{
    public void Configure(EntityTypeBuilder<WebhookEndpoint> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Url).HasMaxLength(500);
        builder.Property(x => x.Description).HasMaxLength(200);
        builder.Property(x => x.Secret).HasMaxLength(400);

        builder.HasIndex(x => new { x.ApiClientId, x.IsActive });
    }
}
