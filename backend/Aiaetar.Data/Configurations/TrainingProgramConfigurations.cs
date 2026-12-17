using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class TrainingProgramConfigurations : IEntityTypeConfiguration<TrainingProgram>
{
    public void Configure(EntityTypeBuilder<TrainingProgram> builder)
    {
        builder.ToTable("Programs");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Title).HasMaxLength(200);
        builder.Property(x => x.TitleAr).HasMaxLength(200);
        builder.Property(x => x.Description).HasMaxLength(4000);
        builder.Property(x => x.DescriptionAr).HasMaxLength(4000);
        builder.Property(x => x.Category).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.ImagePath).HasMaxLength(400);
        builder.Property(x => x.Delivery).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Level).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.SiteCategory).HasConversion<string>().HasMaxLength(16);

        // Codes are unique among live programs: one in the recycle bin doesn't block reusing its code.
        builder.HasIndex(x => x.Code).IsUnique().HasFilter("\"DeletedAt\" IS NULL");
        builder.HasIndex(x => new { x.Status, x.Category });

        builder.HasMany(x => x.Modules)
            .WithOne(x => x.Program)
            .HasForeignKey(x => x.ProgramId)
            .OnDelete(DeleteBehavior.Cascade);

        // A program with cohorts can't be deleted; it's archived instead.
        builder.HasMany(x => x.Cohorts)
            .WithOne(x => x.Program)
            .HasForeignKey(x => x.ProgramId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
