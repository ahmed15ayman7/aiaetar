using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.PortalSpecifications;

// The rows that belong to a facility itself. The facility is a required argument throughout (Architecture rule 12).
public class FacilityDepartmentWithSpecs : BaseSpecification<FacilityDepartment>
{
    public FacilityDepartmentWithSpecs(Guid facilityId)
        : base(x => x.FacilityId == facilityId) => ApplyOrderBy(x => x.CreatedAt);

    public FacilityDepartmentWithSpecs(Guid facilityId, Guid id)
        : base(x => x.FacilityId == facilityId && x.Id == id)
    {
    }

    public static FacilityDepartmentWithSpecs Named(Guid facilityId, string name) => new(x => x.FacilityId == facilityId && x.Name == name);

    private FacilityDepartmentWithSpecs(Expression<Func<FacilityDepartment, bool>> criteria)
        : base(criteria)
    {
    }
}

public class FacilityActivityWithSpecs : BaseSpecification<FacilityActivity>
{
    public FacilityActivityWithSpecs(Guid facilityId, PaginationSpecification paging)
        : base(x => x.FacilityId == facilityId)
    {
        ApplyOrderByDescending(x => x.At);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }
}

public class FacilityRequestWithSpecs : BaseSpecification<FacilityRequest>
{
    // The facility's own list.
    public FacilityRequestWithSpecs(Guid facilityId, PaginationSpecification paging)
        : base(x => x.FacilityId == facilityId)
    {
        ApplyOrderByDescending(x => x.CreatedAt);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    public static FacilityRequestWithSpecs OpenOf(Guid facilityId) =>
        new(x => x.FacilityId == facilityId && x.Status != FacilityRequestStatus.Done);

    // The institute's list, under facilities.manage: every facility.
    public static FacilityRequestWithSpecs ForInstitute(Guid? facilityId, FacilityRequestStatus? status, PaginationSpecification paging)
    {
        var spec = new FacilityRequestWithSpecs(x => (facilityId == null || x.FacilityId == facilityId) && (status == null || x.Status == status));
        spec.ApplyOrderByDescending(x => x.CreatedAt);
        spec.ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        return spec;
    }

    public static FacilityRequestWithSpecs ForInstitute(Guid id) => new(x => x.Id == id);

    private FacilityRequestWithSpecs(Expression<Func<FacilityRequest, bool>> criteria)
        : base(criteria) => AddInclude(x => x.Facility!);
}
