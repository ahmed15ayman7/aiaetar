using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class AuditEntryConfigurations : IEntityTypeConfiguration<AuditEntry>
{
    public void Configure(EntityTypeBuilder<AuditEntry> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Changes).AsJson();

        // The log page (newest first, by user, by action) and a record's own "السجل" tab.
        builder.HasIndex(x => x.At);
        builder.HasIndex(x => new { x.Entity, x.EntityId, x.At });
        builder.HasIndex(x => new { x.ActorId, x.At });
        builder.HasIndex(x => x.OperationId);
    }
}
