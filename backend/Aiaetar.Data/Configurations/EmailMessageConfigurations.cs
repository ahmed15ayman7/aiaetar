using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class EmailMessageConfigurations : IEntityTypeConfiguration<EmailMessage>
{
    public void Configure(EntityTypeBuilder<EmailMessage> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        // Priority stays a number, so the queue can sort by it (High = 0 first).

        // The dispatcher's queue; the daily-limit count; "already sent for this?"; the log, newest first.
        builder.HasIndex(x => new { x.Status, x.NextAttemptAt });
        builder.HasIndex(x => x.SentAt);
        builder.HasIndex(x => new { x.TemplateKey, x.RelatedId });
        builder.HasIndex(x => x.CreatedAt);
        builder.HasIndex(x => x.PersonId);
        builder.HasIndex(x => x.UserId);
    }
}
