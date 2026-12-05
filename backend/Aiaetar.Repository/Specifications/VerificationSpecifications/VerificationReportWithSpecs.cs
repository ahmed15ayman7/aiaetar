using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.VerificationSpecifications;

// Reports from the public page are institute records under quality.view: no owner parameter.
public class VerificationReportWithSpecs : BaseSpecification<VerificationReport>
{
    // Newest first, optionally one status; served by the (Status, CreatedAt) index.
    public VerificationReportWithSpecs(VerificationReportStatus? status, PaginationSpecification paging)
        : base(x => status == null || x.Status == status)
    {
        ApplyOrderByDescending(x => x.CreatedAt);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    // For counting only, e.g. the open reports on the reports screen.
    public VerificationReportWithSpecs(VerificationReportStatus? status)
        : base(x => status == null || x.Status == status)
    {
    }
}
