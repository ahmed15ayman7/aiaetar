using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class ApiPartyConfigurations : IEntityTypeConfiguration<ApiParty>
{
    public void Configure(EntityTypeBuilder<ApiParty> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Name).IsRequired();
        builder.HasIndex(x => x.Name);

        builder.HasOne<User>().WithMany().HasForeignKey(x => x.CreatedById).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(x => x.Keys).WithOne(x => x.Party).HasForeignKey(x => x.PartyId).OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(x => x.Endpoints).WithOne(x => x.Party).HasForeignKey(x => x.PartyId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class ApiKeyConfigurations : IEntityTypeConfiguration<ApiKey>
{
    public void Configure(EntityTypeBuilder<ApiKey> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Prefix).IsRequired();
        builder.Property(x => x.KeyHash).IsRequired();
        builder.Property(x => x.Label).IsRequired();
        builder.Property(x => x.Scopes).AsJson();

        // The auth handler looks a key up by its hash on every request: one unique index, one row.
        builder.HasIndex(x => x.KeyHash).IsUnique();

        builder.HasOne<User>().WithMany().HasForeignKey(x => x.CreatedById).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<User>().WithMany().HasForeignKey(x => x.RevokedById).OnDelete(DeleteBehavior.Restrict);
    }
}

public class WebhookEndpointConfigurations : IEntityTypeConfiguration<WebhookEndpoint>
{
    public void Configure(EntityTypeBuilder<WebhookEndpoint> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Url).IsRequired();
        builder.Property(x => x.Events).AsJson();

        builder.HasIndex(x => new { x.PartyId, x.IsActive });

        builder.HasOne<User>().WithMany().HasForeignKey(x => x.CreatedById).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(x => x.Deliveries).WithOne(x => x.Endpoint).HasForeignKey(x => x.EndpointId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class WebhookDeliveryConfigurations : IEntityTypeConfiguration<WebhookDelivery>
{
    public void Configure(EntityTypeBuilder<WebhookDelivery> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.EventType).IsRequired();
        builder.Property(x => x.DedupeKey).IsRequired();
        builder.Property(x => x.Payload).HasColumnType("jsonb");
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);

        // One event to one endpoint once.
        builder.HasIndex(x => new { x.EndpointId, x.DedupeKey }).IsUnique();

        // The dispatcher's query: what is due now.
        builder.HasIndex(x => new { x.Status, x.NextAttemptAt });

        // The admin list: newest first per endpoint.
        builder.HasIndex(x => new { x.EndpointId, x.CreatedAt });

        builder.HasMany(x => x.Attempts).WithOne().HasForeignKey(x => x.DeliveryId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class WebhookDeliveryAttemptConfigurations : IEntityTypeConfiguration<WebhookDeliveryAttempt>
{
    public void Configure(EntityTypeBuilder<WebhookDeliveryAttempt> builder)
    {
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.DeliveryId, x.AttemptNumber }).IsUnique();
    }
}
