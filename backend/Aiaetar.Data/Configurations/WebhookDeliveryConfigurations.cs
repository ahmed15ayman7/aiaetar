using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class WebhookDeliveryConfigurations : IEntityTypeConfiguration<WebhookDelivery>
{
    public void Configure(EntityTypeBuilder<WebhookDelivery> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.EventType).HasMaxLength(60);
        builder.Property(x => x.Payload).HasMaxLength(8000);
        builder.Property(x => x.ResponseBody).HasMaxLength(2000);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);

        // The job reads what is due next; the screen reads one endpoint's history newest first.
        builder.HasIndex(x => new { x.Status, x.NextAttemptAt });
        builder.HasIndex(x => new { x.WebhookEndpointId, x.CreatedAt });
    }
}
