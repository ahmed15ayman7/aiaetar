using Aiaetar.Data.Entities;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.AssistantSpecifications;

// The unanswered list: the most asked first. Not owned: it is the institute's, read by assistant.manage.
public class UnansweredQuestionWithSpecs : BaseSpecification<UnansweredQuestion>
{
    public UnansweredQuestionWithSpecs(PaginationSpecification paging)
    {
        ApplyOrderByDescending(x => x.Count);
        ApplyThenBy(x => x.Id);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    // For counting.
    public UnansweredQuestionWithSpecs()
    {
    }
}
