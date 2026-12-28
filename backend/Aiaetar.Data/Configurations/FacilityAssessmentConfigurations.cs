using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class FacilityAssessmentConfigurations : IEntityTypeConfiguration<FacilityAssessment>
{
    public void Configure(EntityTypeBuilder<FacilityAssessment> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Type).HasConversion<string>().HasMaxLength(32);
        builder.Property(x => x.Stage).HasConversion<string>().HasMaxLength(24);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
        builder.Property(x => x.LeadAuditor).HasMaxLength(200);
        builder.Property(x => x.Owner).HasMaxLength(200);
        builder.Property(x => x.Operator).HasMaxLength(200);
        builder.Property(x => x.FacilitiesManager).HasMaxLength(200);
        builder.Property(x => x.Conclusion).HasMaxLength(4000);
        builder.Property(x => x.ReturnReason).HasMaxLength(500);
        builder.Property(x => x.Standards).AsJson();
        builder.Property(x => x.ExcludedAreas).AsJson();
        builder.Property(x => x.Plan).AsJson();

        builder.HasIndex(x => x.Number).IsUnique();
        builder.HasIndex(x => new { x.Status, x.AuditDate });

        builder.HasOne(x => x.Facility).WithMany().HasForeignKey(x => x.FacilityId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(x => x.Items).WithOne(x => x.Assessment).HasForeignKey(x => x.AssessmentId).OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(x => x.FollowUps).WithOne(x => x.Assessment).HasForeignKey(x => x.AssessmentId).OnDelete(DeleteBehavior.Cascade);
        // An assessment with recorded findings can't be deleted from under them.
        builder.HasMany(x => x.Findings).WithOne(x => x.Assessment).HasForeignKey(x => x.AssessmentId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class AssessmentItemConfigurations : IEntityTypeConfiguration<AssessmentItem>
{
    public void Configure(EntityTypeBuilder<AssessmentItem> builder)
    {
        builder.ToTable("AssessmentItems");
        builder.HasKey(x => x.Id);
        // The id is set in code: without this, a row added to a loaded assessment is taken for an update.
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Result).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Note).HasMaxLength(1000);
        builder.HasIndex(x => new { x.AssessmentId, x.Position }).IsUnique();
        builder.HasOne<StoredFile>().WithMany().HasForeignKey(x => x.EvidenceFileId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class AssessmentFollowUpConfigurations : IEntityTypeConfiguration<AssessmentFollowUp>
{
    public void Configure(EntityTypeBuilder<AssessmentFollowUp> builder)
    {
        builder.ToTable("AssessmentFollowUps");
        builder.HasKey(x => x.Id);
        // The id is set in code: without this, a row added to a loaded assessment is taken for an update.
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Kind).HasConversion<string>().HasMaxLength(24);
        builder.Property(x => x.Note).HasMaxLength(500);
        builder.HasIndex(x => x.DueOn);
    }
}

public class QualityFindingConfigurations : IEntityTypeConfiguration<QualityFinding>
{
    public void Configure(EntityTypeBuilder<QualityFinding> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Class).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(24);
        builder.Property(x => x.Requirement).HasMaxLength(500);
        builder.Property(x => x.Evidence).HasMaxLength(2000);
        builder.Property(x => x.Responsible).HasMaxLength(200);
        builder.Property(x => x.Resolution).HasMaxLength(2000);
        builder.Property(x => x.VerificationNote).HasMaxLength(1000);

        builder.Property(x => x.DepartmentNote).HasMaxLength(300);

        builder.HasIndex(x => x.Number).IsUnique();
        builder.HasIndex(x => new { x.Status, x.DueOn });
        // The facility's own list in its portal.
        builder.HasIndex(x => new { x.FacilityId, x.CreatedAt });
        builder.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId).OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Facility).WithMany().HasForeignKey(x => x.FacilityId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<StoredFile>().WithMany().HasForeignKey(x => x.ResolutionFileId).OnDelete(DeleteBehavior.Restrict);
    }
}
