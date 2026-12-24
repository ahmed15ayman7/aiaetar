using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.TeamSpecifications;

// The about page's leadership block is site copy: a draft never reaches it, and the order is the one the institute set.
public class TeamMemberProfileWithSpecs : BaseSpecification<TeamMemberProfile>
{
    public TeamMemberProfileWithSpecs(bool? isPublished, PaginationSpecification paging)
        : base(x => isPublished == null || x.IsPublished == isPublished)
    {
        ApplyOrderBy(x => x.DisplayOrder);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    // For counting with the same filter (no paging).
    public TeamMemberProfileWithSpecs(bool? isPublished)
        : base(x => isPublished == null || x.IsPublished == isPublished)
    {
    }

    // Everything the public block shows, in the institute's order.
    public TeamMemberProfileWithSpecs()
        : base(x => x.IsPublished)
    {
        ApplyOrderBy(x => x.DisplayOrder);
    }

    private TeamMemberProfileWithSpecs(Expression<Func<TeamMemberProfile, bool>> criteria)
        : base(criteria)
    {
    }
}
