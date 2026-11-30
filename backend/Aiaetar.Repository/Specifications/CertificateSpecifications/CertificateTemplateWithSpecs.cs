using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.CertificateSpecifications;

public class CertificateTemplateWithSpecs : BaseSpecification<CertificateTemplate>
{
    public CertificateTemplateWithSpecs()
        : base(x => true)
    {
        ApplyOrderBy(x => x.Number);
    }

    public CertificateTemplateWithSpecs(string typeCode)
        : base(x => x.TypeCode == typeCode)
    {
    }
}
