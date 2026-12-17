using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class InAppNotificationConfigurations : IEntityTypeConfiguration<InAppNotification>
{
    public void Configure(EntityTypeBuilder<InAppNotification> builder)
    {
        builder.HasKey(x => x.Id);

        // The bell: this person's rows newest first, and their unread count.
        builder.HasIndex(x => new { x.UserId, x.CreatedAt });
        builder.HasIndex(x => new { x.UserId, x.ReadAt });

        // The "already told them?" check before adding (see the entity: not unique on purpose).
        builder.HasIndex(x => new { x.UserId, x.DedupeKey });

        // A deleted account takes its own notifications with it.
        builder.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}
