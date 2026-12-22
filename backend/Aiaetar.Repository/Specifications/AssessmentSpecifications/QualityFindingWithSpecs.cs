using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.AssessmentSpecifications;

public class QualityFindingWithSpecs : BaseSpecification<QualityFinding>
{
    public QualityFindingWithSpecs(Guid id)
        : base(x => x.Id == id) => AddNames();

    public QualityFindingWithSpecs(FindingListFilter filter, PaginationSpecification paging)
        : base(BuildListPredicate(filter))
    {
        AddNames();
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderByDescending(x => x.CreatedAt);
    }

    // The department page: everything still open, plus whatever was opened or closed since a moment.
    public static QualityFindingWithSpecs OpenOrActiveSince(DateTime from) =>
        new(x => x.Status != FindingStatus.Closed || x.CreatedAt >= from || x.ClosedAt >= from);

    private QualityFindingWithSpecs(Expression<Func<QualityFinding, bool>> criteria)
        : base(criteria) => AddInclude(x => x.Facility!);

    private void AddNames()
    {
        AddInclude(x => x.Facility!);
        AddInclude(x => x.Assessment!);
    }

    private static Expression<Func<QualityFinding, bool>> BuildListPredicate(FindingListFilter f) =>
        x => (f.FacilityId == null || x.FacilityId == f.FacilityId)
            && (f.Class == null || x.Class == f.Class)
            && (f.Status == null || x.Status == f.Status)
            && (f.Search == null || x.Number.Contains(f.Search) || x.Requirement.Contains(f.Search)
                || x.Facility!.Name.Contains(f.Search) || x.Facility!.NameAr!.Contains(f.Search));
}

public sealed record FindingListFilter(Guid? FacilityId, FindingClass? Class, FindingStatus? Status, string? Search);
