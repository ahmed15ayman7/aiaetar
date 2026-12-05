using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.CertificateSpecifications;

// Bulk-issue uploads are institute records under certificates.draft, shared by everyone who prepares drafts: no owner.
public class BulkIssueJobWithSpecs : BaseSpecification<BulkIssueJob>
{
    // One upload with its rows in sheet order, its cohort (and program) and template.
    public BulkIssueJobWithSpecs(Guid id) : base(x => x.Id == id)
    {
        AddInclude("Rows");
        AddInclude("Cohort.Program");
        AddInclude(x => x.Template!);
        ApplySplitQuery();
    }

    // Newest first, for the list.
    public BulkIssueJobWithSpecs(PaginationSpecification paging) : base(x => true)
    {
        AddInclude("Cohort.Program");
        AddInclude(x => x.Template!);
        ApplyOrderByDescending(x => x.CreatedAt);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    private BulkIssueJobWithSpecs(BulkIssueStatus status) : base(x => x.Status == status)
    {
        ApplyOrderBy(x => x.ConfirmedAt!);
    }

    // Confirmed uploads waiting for the job, oldest first.
    public static BulkIssueJobWithSpecs Queued() => new(BulkIssueStatus.Queued);
}
