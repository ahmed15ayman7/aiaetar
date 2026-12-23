using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.TrainerSpecifications;

// The trainers page is site copy: a draft never reaches it, and the order is the one the institute set.
public class TrainerProfileWithSpecs : BaseSpecification<TrainerProfile>
{
    public TrainerProfileWithSpecs(bool? isPublished, PaginationSpecification paging)
        : base(x => isPublished == null || x.IsPublished == isPublished)
    {
        ApplyOrderBy(x => x.DisplayOrder);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    // For counting with the same filter (no paging).
    public TrainerProfileWithSpecs(bool? isPublished)
        : base(x => isPublished == null || x.IsPublished == isPublished)
    {
    }

    // Everything the public page shows, in the institute's order.
    public TrainerProfileWithSpecs()
        : base(x => x.IsPublished)
    {
        ApplyOrderBy(x => x.DisplayOrder);
    }

    // A photo is public only while a published profile carries it.
    public static TrainerProfileWithSpecs PublishedWithPhoto(Guid fileId) =>
        new(x => x.IsPublished && x.PhotoFileId == fileId);

    private TrainerProfileWithSpecs(Expression<Func<TrainerProfile, bool>> criteria)
        : base(criteria)
    {
    }
}
