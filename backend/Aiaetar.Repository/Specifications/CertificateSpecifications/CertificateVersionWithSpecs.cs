using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;

namespace Aiaetar.Repository.Specifications.CertificateSpecifications;

// Institute records under certificates.* permissions; no owner parameter (see CertificateWithSpecs).
public class CertificateVersionWithSpecs : BaseSpecification<CertificateVersion>
{
    // One version with its certificate and template: everything printed on the PDF.
    public CertificateVersionWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddInclude("Certificate.Template");
    }

    // The PDF job's next batch: approved versions waiting for their PDF, oldest approval first.
    // Served by the (PdfStatus, DecidedAt) index.
    public static CertificateVersionWithSpecs PendingPdf(int take)
    {
        var spec = new CertificateVersionWithSpecs(x => x.PdfStatus == PdfStatus.Pending);
        spec.ApplyOrderBy(x => x.DecidedAt!);
        spec.ApplyPaging(0, take);
        return spec;
    }

    private CertificateVersionWithSpecs(Expression<Func<CertificateVersion, bool>> criteria)
        : base(criteria)
    {
    }
}
