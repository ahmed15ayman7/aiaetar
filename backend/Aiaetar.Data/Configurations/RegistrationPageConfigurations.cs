using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class RegistrationPageConfigurations : IEntityTypeConfiguration<RegistrationPage>
{
    public void Configure(EntityTypeBuilder<RegistrationPage> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Slug).HasMaxLength(60);
        builder.Property(x => x.FeeTextAr).HasMaxLength(80);
        builder.Property(x => x.FeeText).HasMaxLength(80);
        builder.Property(x => x.ReceivesAr).HasMaxLength(2000);
        builder.Property(x => x.Receives).HasMaxLength(2000);
        builder.Property(x => x.Questions).AsJson();

        builder.HasIndex(x => x.Slug).IsUnique();
        builder.HasIndex(x => x.ProgramId).IsUnique();
        builder.HasOne(x => x.Program)
            .WithMany()
            .HasForeignKey(x => x.ProgramId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
