using Aiaetar.Data.Entities;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.AssistantSpecifications;

// The unanswered list: the most asked first. Not owned: it is the institute's, read by assistant.manage.
public class UnansweredQuestionWithSpecs : BaseSpecification<UnansweredQuestion>
{
    public UnansweredQuestionWithSpecs(PaginationSpecification paging)
        : this()
    {
        ApplyOrderByDescending(x => x.Count);
        ApplyThenBy(x => x.Id);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    // What one facility's people asked its manual without an answer, for that facility's managers.
    public UnansweredQuestionWithSpecs(Guid facilityId, int take)
        : base(x => x.FacilityId == facilityId)
    {
        ApplyOrderByDescending(x => x.Count);
        ApplyThenBy(x => x.Id);
        ApplyPaging(0, take);
    }

    // For counting.
    public UnansweredQuestionWithSpecs()
        : base(x => x.FacilityId == null)
    {
    }
}
