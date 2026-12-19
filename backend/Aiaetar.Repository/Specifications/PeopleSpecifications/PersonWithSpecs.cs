using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.PeopleSpecifications;

// The person registry is institute-wide, managed under people.* permissions, not rows owned by one user,
// so no owner parameter (CLAUDE.md Architecture rule 12 applies to user-owned data).
public class PersonWithSpecs : BaseSpecification<Person>
{
    public PersonWithSpecs(Guid id)
        : base(x => x.Id == id && x.DeletedAt == null)
    {
        AddInclude(x => x.Roles);
    }

    public PersonWithSpecs(PersonListFilter filter, PaginationSpecification paging)
        : base(BuildListPredicate(filter))
    {
        AddInclude(x => x.Roles);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderBy(x => x.FullName);
    }

    // Live people by id, with roles, in one query (e.g. checking a cohort's trainers).
    public static PersonWithSpecs ByIds(IReadOnlyCollection<Guid> ids) => new(x => ids.Contains(x.Id) && x.DeletedAt == null);

    // With their roles, to copy them whole (test → live).
    public static PersonWithSpecs ByIdsWithRoles(IReadOnlyCollection<Guid> ids)
    {
        var spec = ByIds(ids);
        spec.AddInclude(x => x.Roles);
        return spec;
    }

    // The duplicate check: soft-deleted people count too, because the unique index covers them.
    public static PersonWithSpecs ByIdNumberHash(string idNumberHash) => new(x => x.IdNumberHash == idNumberHash);

    // Everyone in a bulk-issue file at once.
    public static PersonWithSpecs ByIdNumberHashes(IReadOnlyCollection<string> idNumberHashes) =>
        new(x => idNumberHashes.Contains(x.IdNumberHash));

    private PersonWithSpecs(Expression<Func<Person, bool>> criteria)
        : base(criteria)
    {
        AddInclude(x => x.Roles);
    }

    private static Expression<Func<Person, bool>> BuildListPredicate(PersonListFilter f) =>
        x => x.DeletedAt == null
            && (f.Role == null || x.Roles.Any(r => r.Role == f.Role))
            && (f.Nationality == null || x.Nationality == f.Nationality)
            && (f.Gender == null || x.Gender == f.Gender)
            && (!f.IncompleteOnly || x.FullNameAr == null || x.Email == null || x.PhoneHash == null)
            && (f.SearchText == null
                || x.SearchText.Contains(f.SearchText)
                || f.IdNumberHashes.Contains(x.IdNumberHash)
                || (f.PhoneHash != null && x.PhoneHash == f.PhoneHash));
}

// SearchText is already normalized; the hashes are set when the search term looks like an ID or a phone number
// (an ID-shaped term is hashed as both a national ID and a passport number).
public sealed record PersonListFilter(
    string? SearchText,
    IReadOnlyCollection<string> IdNumberHashes,
    string? PhoneHash,
    PersonRoleType? Role,
    string? Nationality,
    Gender? Gender,
    bool IncompleteOnly);
