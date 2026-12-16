using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.FacilitySpecifications;

// The facility registry is institute-wide, managed under facilities.* permissions, not rows owned by one user,
// so no owner parameter (CLAUDE.md Architecture rule 12 applies to user-owned data).
public class FacilityWithSpecs : BaseSpecification<Facility>
{
    public FacilityWithSpecs(Guid id)
        : base(x => x.Id == id && x.DeletedAt == null)
    {
    }

    public FacilityWithSpecs(FacilityListFilter filter, PaginationSpecification paging)
        : base(BuildListPredicate(filter))
    {
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderBy(x => x.Name);
    }

    // The duplicate check: a retired facility still holds its commercial register.
    public static FacilityWithSpecs ByCommercialRegister(string commercialRegister) =>
        new(x => x.CommercialRegister == commercialRegister);

    // Live facilities by id, in one query (e.g. the holders of a batch of facility certificates).
    public static FacilityWithSpecs ByIds(IReadOnlyCollection<Guid> ids) =>
        new(x => ids.Contains(x.Id) && x.DeletedAt == null);

    private FacilityWithSpecs(Expression<Func<Facility, bool>> criteria)
        : base(criteria)
    {
    }

    private static Expression<Func<Facility, bool>> BuildListPredicate(FacilityListFilter f) =>
        x => x.DeletedAt == null
            && (f.IsActive == null || x.IsActive == f.IsActive)
            && (f.SearchText == null || x.SearchText.Contains(f.SearchText));
}

public sealed record FacilityListFilter(string? SearchText, bool? IsActive);
