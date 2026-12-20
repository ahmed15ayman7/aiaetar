using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.AssistantSpecifications;

public sealed record KnowledgeFilter(AssistantAudience? Audience, AssistantAnswerSource? Source, KnowledgeStatus? Status, string? Search);

// The knowledge-base screen: grouped by audience, in the order the entries were added, searchable across both languages and variants.
public class KnowledgeEntryWithSpecs : BaseSpecification<KnowledgeEntry>
{
    public KnowledgeEntryWithSpecs(KnowledgeFilter filter, PaginationSpecification paging)
        : base(BuildPredicate(filter))
    {
        ApplyOrderBy(x => x.Audience);
        ApplyThenBy(x => x.Id);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    // For counting with the same filter (no paging).
    public KnowledgeEntryWithSpecs(KnowledgeFilter filter)
        : base(BuildPredicate(filter))
    {
    }

    // What the public assistant answers from: published entries, without the staff ones.
    public static KnowledgeEntryWithSpecs PublishedForPublic() => new(x => x.Status == KnowledgeStatus.Published && x.Audience != AssistantAudience.Staff);

    // What the dashboard's assistant answers from; the caller's permissions narrow it further in the service.
    public static KnowledgeEntryWithSpecs PublishedForStaff() => new(x => x.Status == KnowledgeStatus.Published && x.Audience == AssistantAudience.Staff);

    private KnowledgeEntryWithSpecs(Expression<Func<KnowledgeEntry, bool>> predicate)
        : base(predicate)
    {
        ApplyOrderBy(x => x.Audience);
        ApplyThenBy(x => x.Id);
    }

    private static Expression<Func<KnowledgeEntry, bool>> BuildPredicate(KnowledgeFilter f)
    {
        var search = string.IsNullOrWhiteSpace(f.Search) ? null : f.Search.Trim().ToLower();
        return x => (f.Audience == null || x.Audience == f.Audience)
            && (f.Source == null || x.Source == f.Source)
            && (f.Status == null || x.Status == f.Status)
            && (search == null
                || x.QuestionAr.ToLower().Contains(search)
                || (x.QuestionEn != null && x.QuestionEn.ToLower().Contains(search))
                || (x.Variants != null && x.Variants.ToLower().Contains(search))
                || (x.AnswerAr != null && x.AnswerAr.ToLower().Contains(search))
                || (x.AnswerEn != null && x.AnswerEn.ToLower().Contains(search)));
    }
}
