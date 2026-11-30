using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class CohortTrainerConfigurations : IEntityTypeConfiguration<CohortTrainer>
{
    public void Configure(EntityTypeBuilder<CohortTrainer> builder)
    {
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.CohortId, x.PersonId }).IsUnique();

        // "Cohorts this trainer teaches" filter.
        builder.HasIndex(x => x.PersonId);

        builder.HasOne(x => x.Person)
            .WithMany()
            .HasForeignKey(x => x.PersonId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
