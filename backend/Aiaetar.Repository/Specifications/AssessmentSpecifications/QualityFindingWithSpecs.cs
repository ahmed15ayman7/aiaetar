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

    // A facility's own findings in its portal, cut to one department for its head. A finding raised inside an assessment
    // shows only once that assessment is approved: before that it is the auditors' working paper.
    public static QualityFindingWithSpecs ForFacility(Guid facilityId, Guid? departmentId, int take)
    {
        var spec = new QualityFindingWithSpecs(x => x.FacilityId == facilityId
            && (departmentId == null || x.DepartmentId == departmentId)
            && (x.AssessmentId == null || x.Assessment!.Status == AssessmentStatus.Approved));
        spec.AddInclude(x => x.Department!);
        spec.AddInclude(x => x.Assessment!);
        spec.ApplyOrderByDescending(x => x.CreatedAt);
        spec.ApplyPaging(0, take);
        return spec;
    }

    public static QualityFindingWithSpecs ForFacility(Guid facilityId, Guid? departmentId, Guid id) =>
        new(x => x.Id == id && x.FacilityId == facilityId
            && (departmentId == null || x.DepartmentId == departmentId)
            && (x.AssessmentId == null || x.Assessment!.Status == AssessmentStatus.Approved));

    public static QualityFindingWithSpecs OfDepartment(Guid departmentId) => new(x => x.DepartmentId == departmentId);

    // The department page: everything still open, plus whatever was opened or closed since a moment.
    public static QualityFindingWithSpecs OpenOrActiveSince(DateTime from) =>
        new(x => x.Status != FindingStatus.Closed || x.CreatedAt >= from || x.ClosedAt >= from);

    private QualityFindingWithSpecs(Expression<Func<QualityFinding, bool>> criteria)
        : base(criteria) => AddInclude(x => x.Facility!);

    private void AddNames()
    {
        AddInclude(x => x.Facility!);
        AddInclude(x => x.Assessment!);
        AddInclude(x => x.Department!);
    }

    private static Expression<Func<QualityFinding, bool>> BuildListPredicate(FindingListFilter f) =>
        x => (f.FacilityId == null || x.FacilityId == f.FacilityId)
            && (f.Class == null || x.Class == f.Class)
            && (f.Status == null || x.Status == f.Status)
            && (f.Search == null || x.Number.Contains(f.Search) || x.Requirement.Contains(f.Search)
                || x.Facility!.Name.Contains(f.Search) || x.Facility!.NameAr!.Contains(f.Search));
}

public sealed record FindingListFilter(Guid? FacilityId, FindingClass? Class, FindingStatus? Status, string? Search);
