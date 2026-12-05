using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.ReportSpecifications;

// Every certificate that left the institute in a period, whatever its state now: a certificate that was issued and
// later revoked or suspended still counts as issued, so the figure doesn't move when the register changes.
// Only IssuedAt is read, so the entity comes back without its versions or events.
public class IssuedCertificateWithSpecs : BaseSpecification<Certificate>
{
    public IssuedCertificateWithSpecs(DateTime from, DateTime to)
        : base(x => x.IssuedAt != null && x.IssuedAt >= from && x.IssuedAt < to)
    {
    }
}

// The same for the other documents register: an issued document stays counted after it is withdrawn.
public class IssuedDocumentWithSpecs : BaseSpecification<Document>
{
    public IssuedDocumentWithSpecs(DateTime from, DateTime to)
        : base(x => x.IssuedAt != null && x.IssuedAt >= from && x.IssuedAt < to)
    {
    }
}
