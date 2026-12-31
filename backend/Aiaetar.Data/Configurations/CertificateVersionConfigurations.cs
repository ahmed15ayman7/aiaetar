using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class CertificateVersionConfigurations : IEntityTypeConfiguration<CertificateVersion>
{
    public void Configure(EntityTypeBuilder<CertificateVersion> builder)
    {
        builder.HasKey(x => x.Id);
        builder.Property(x => x.State).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.HolderName).HasMaxLength(200);
        builder.Property(x => x.HolderNameAr).HasMaxLength(200);
        builder.Property(x => x.ProgramTitle).HasMaxLength(200);
        builder.Property(x => x.ProgramTitleAr).HasMaxLength(200);
        builder.Property(x => x.Fields).AsJson();
        builder.Property(x => x.Warnings).AsJson();
        builder.Property(x => x.CorrectionReason).HasMaxLength(1000);
        builder.Property(x => x.SupportingDocumentRef).HasMaxLength(200);
        builder.Property(x => x.ReturnReason).HasMaxLength(1000);
        builder.Property(x => x.PdfSha256).HasMaxLength(64);
        builder.Property(x => x.PdfEnSha256).HasMaxLength(64);
        builder.Property(x => x.PdfStatus).HasConversion<string>().HasMaxLength(16);
        builder.Property(x => x.PdfError).HasMaxLength(1000);

        // The PDF job's queue, and the verification page's "is this PDF ours?" lookup by fingerprint.
        builder.HasIndex(x => new { x.PdfStatus, x.DecidedAt });
        builder.HasIndex(x => x.PdfSha256);
        builder.HasIndex(x => x.PdfEnSha256);

        builder.HasIndex(x => new { x.CertificateId, x.Number }).IsUnique();

        // "مستني اعتمادك": pending versions, oldest submission first.
        builder.HasIndex(x => new { x.State, x.SubmittedAt });
    }
}
