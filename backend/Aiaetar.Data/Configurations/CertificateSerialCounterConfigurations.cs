using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Configurations;

public class CertificateSerialCounterConfigurations : IEntityTypeConfiguration<CertificateSerialCounter>
{
    public void Configure(EntityTypeBuilder<CertificateSerialCounter> builder)
    {
        // The upsert in UnitOfWork.NextCertificateSerialAsync conflicts on this key.
        builder.HasKey(x => new { x.TemplateCode, x.Year });
    }
}
