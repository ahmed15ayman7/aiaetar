using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class ProgramModuleConfigurations : IEntityTypeConfiguration<ProgramModule>
{
    public void Configure(EntityTypeBuilder<ProgramModule> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Title).HasMaxLength(200);
        builder.Property(x => x.TitleAr).HasMaxLength(200);
        builder.Property(x => x.Objectives).HasMaxLength(2000);
        builder.Property(x => x.ObjectivesAr).HasMaxLength(2000);
        builder.HasIndex(x => new { x.ProgramId, x.Order }).IsUnique();
    }
}
