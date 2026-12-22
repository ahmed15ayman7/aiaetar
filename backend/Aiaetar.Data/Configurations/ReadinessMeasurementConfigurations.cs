using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class ReadinessMeasurementConfigurations : IEntityTypeConfiguration<ReadinessMeasurement>
{
    public void Configure(EntityTypeBuilder<ReadinessMeasurement> builder)
    {
        builder.ToTable("ReadinessMeasurements");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => x.Number).IsUnique();

        // One for each assessment, gone with it when the assessment is deleted for good.
        builder.HasOne(x => x.Assessment).WithOne(x => x.Measurement).HasForeignKey<ReadinessMeasurement>(x => x.AssessmentId).OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(x => x.Answers).WithOne(x => x.Measurement).HasForeignKey(x => x.MeasurementId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<StoredFile>().WithMany().HasForeignKey(x => x.OwnerCopyFileId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<StoredFile>().WithMany().HasForeignKey(x => x.OperatorCopyFileId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<StoredFile>().WithMany().HasForeignKey(x => x.FacilitiesCopyFileId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class MeasurementAnswerConfigurations : IEntityTypeConfiguration<MeasurementAnswer>
{
    public void Configure(EntityTypeBuilder<MeasurementAnswer> builder)
    {
        builder.ToTable("MeasurementAnswers");
        builder.HasKey(x => x.Id);
        // The id is set in code: without this, a row added to a loaded measurement is taken for an update.
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Result).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.EvidenceReference).HasMaxLength(200);
        builder.Property(x => x.Note).HasMaxLength(1000);
        builder.Property(x => x.Responsible).HasMaxLength(200);
        builder.HasIndex(x => new { x.MeasurementId, x.Position }).IsUnique();
        builder.HasOne<StoredFile>().WithMany().HasForeignKey(x => x.EvidenceFileId).OnDelete(DeleteBehavior.Restrict);
    }
}
