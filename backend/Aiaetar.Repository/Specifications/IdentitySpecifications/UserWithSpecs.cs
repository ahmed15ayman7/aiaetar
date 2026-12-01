using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.IdentitySpecifications;

// Staff accounts are institute-wide records managed under users.manage, not rows owned by one user,
// so there is no owner parameter here (CLAUDE.md Architecture rule 12 applies to user-owned data).
public class UserWithSpecs : BaseSpecification<User>
{
    public UserWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddAccessIncludes();
    }

    public UserWithSpecs(string? search, string? roleName, bool? isActive, PaginationSpecification paging)
        : base(BuildListPredicate(search, roleName, isActive))
    {
        AddAccessIncludes();
        ApplySplitQuery();
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderBy(x => x.FullName);
    }

    // Every active account with its role and exceptions: used to protect the last user who can manage users.
    public static UserWithSpecs ActiveWithAccess() => new(x => x.IsActive);

    // Names for a page of audit entries, in one query.
    public static UserWithSpecs ByIds(IReadOnlyCollection<Guid> ids) => new(x => ids.Contains(x.Id));

    // Who gets the CEO's emails (daily digest, security alerts): active accounts with that role.
    public static UserWithSpecs ActiveInRole(string roleName) => new(x => x.IsActive && x.UserRoles.Any(r => r.Role!.Name == roleName));

    private UserWithSpecs(Expression<Func<User, bool>> criteria)
        : base(criteria)
    {
        AddAccessIncludes();
        ApplySplitQuery();
    }

    private void AddAccessIncludes()
    {
        AddInclude("UserRoles.Role");
        AddInclude(x => x.Permissions);
    }

    private static Expression<Func<User, bool>> BuildListPredicate(string? search, string? roleName, bool? isActive)
    {
        var term = search?.Trim().ToUpperInvariant();
        return x => (!isActive.HasValue || x.IsActive == isActive)
            && (string.IsNullOrEmpty(roleName) || x.UserRoles.Any(r => r.Role!.Name == roleName))
            && (string.IsNullOrEmpty(term)
                || x.FullName.ToUpper().Contains(term)
                || (x.FullNameAr != null && x.FullNameAr.Contains(search!.Trim()))
                || (x.NormalizedEmail != null && x.NormalizedEmail.Contains(term)));
    }
}
