using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.RegistrationSpecifications;

public class RegistrationWithSpecs : BaseSpecification<Registration>
{
    public RegistrationWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddInclude("Page.Program");
    }

    // One page's requests, newest first. The search covers the applicant, not the answers.
    public RegistrationWithSpecs(Guid pageId, RegistrationStatus? status, string? search, PaginationSpecification paging)
        : base(BuildPredicate(pageId, status, search?.Trim().ToLower()))
    {
        ApplyOrderByDescending(x => x.CreatedAt);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    private static Expression<Func<Registration, bool>> BuildPredicate(Guid pageId, RegistrationStatus? status, string? term) =>
        x => x.PageId == pageId
            && (status == null || x.Status == status)
            && (string.IsNullOrEmpty(term) || x.Name.ToLower().Contains(term) || x.Email.Contains(term) || x.Phone.Contains(term));
}
