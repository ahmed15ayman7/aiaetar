using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.MagazineSpecifications;

public class MagazineSubmissionWithSpecs : BaseSpecification<MagazineSubmission>
{
    public MagazineSubmissionWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddInclude(x => x.Versions);
        AddInclude(x => x.Events);
        ApplySplitQuery();
    }

    public MagazineSubmissionWithSpecs(MagazineSubmissionStatus? status, Guid? categoryId, string? search, PaginationSpecification paging)
        : base(BuildPredicate(status, categoryId, search))
    {
        AddInclude(x => x.Versions);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderByDescending(x => x.CreatedAt);
    }

    private MagazineSubmissionWithSpecs(Expression<Func<MagazineSubmission, bool>> criteria)
        : base(criteria)
    {
        AddInclude(x => x.Versions);
        AddInclude(x => x.Events);
        ApplySplitQuery();
    }

    // The writer's private link: looked up by the hash of the token, never by the token itself.
    public static MagazineSubmissionWithSpecs ByToken(string tokenHash) => new(x => x.AccessTokenHash == tokenHash);

    private static Expression<Func<MagazineSubmission, bool>> BuildPredicate(
        MagazineSubmissionStatus? status, Guid? categoryId, string? search) =>
        x => (status == null || x.Status == status)
            && (categoryId == null || x.CategoryId == categoryId)
            && (search == null || x.Title.Contains(search) || x.FullName.Contains(search)
                || x.Email.Contains(search) || x.TrackingNumber.Contains(search));
}
