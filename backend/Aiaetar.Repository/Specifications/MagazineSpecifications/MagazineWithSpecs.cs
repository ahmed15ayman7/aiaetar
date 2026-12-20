using System.Linq.Expressions;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.MagazineSpecifications;

public class MagazineIssueWithSpecs : BaseSpecification<MagazineIssue>
{
    public MagazineIssueWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddInclude(x => x.Pages);
        AddInclude(x => x.Articles);
        ApplySplitQuery();
    }

    // The public issue page, by its year and month.
    public MagazineIssueWithSpecs(int year, int month)
        : base(x => x.Year == year && x.Month == month && x.Status == MagazineIssueStatus.Published)
    {
        AddInclude(x => x.Pages);
        AddInclude("Articles.Category");
        ApplySplitQuery();
    }

    public MagazineIssueWithSpecs(MagazineIssueListFilter filter, PaginationSpecification paging)
        : base(BuildPredicate(filter))
    {
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderByDescending(x => x.Year);
        ApplyThenBy(x => x.Month);
    }

    // The newest published issue: the cover on /magazine.
    public static MagazineIssueWithSpecs LatestPublished() => new(
        x => x.Status == MagazineIssueStatus.Published, withArticles: true);

    // Another issue that holds this number or this month: two can't be live at once.
    public static MagazineIssueWithSpecs Clashing(Guid id, int number, int year, int month) => new(
        x => x.Id != id && (x.Number == number || (x.Year == year && x.Month == month)), withArticles: false);

    private MagazineIssueWithSpecs(Expression<Func<MagazineIssue, bool>> criteria, bool withArticles)
        : base(criteria)
    {
        if (withArticles)
        {
            AddInclude(x => x.Articles);
            AddInclude(x => x.Pages);
        }

        ApplyOrderByDescending(x => x.Year);
        ApplyThenBy(x => x.Month);
        ApplyPaging(0, 1);
    }

    private static Expression<Func<MagazineIssue, bool>> BuildPredicate(MagazineIssueListFilter f) =>
        x => (f.Year == null || x.Year == f.Year)
            && (f.Status == null || x.Status == f.Status)
            && (!f.PublishedOnly || x.Status == MagazineIssueStatus.Published)
            && (f.Search == null || x.Title.Contains(f.Search) || x.TitleAr!.Contains(f.Search) || x.CoverTopic!.Contains(f.Search));
}

public sealed record MagazineIssueListFilter(int? Year, MagazineIssueStatus? Status, bool PublishedOnly, string? Search);

public class MagazineArticleWithSpecs : BaseSpecification<MagazineArticle>
{
    public MagazineArticleWithSpecs(Guid id)
        : base(x => x.Id == id)
    {
        AddInclude(x => x.Category!);
        AddInclude(x => x.Issue!);
    }

    public MagazineArticleWithSpecs(MagazineArticleListFilter filter, PaginationSpecification paging)
        : base(BuildPredicate(filter))
    {
        AddInclude(x => x.Category!);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
        ApplyOrderByDescending(x => x.CreatedAt);
    }

    private MagazineArticleWithSpecs(Expression<Func<MagazineArticle, bool>> criteria, bool withIssue, bool pageOrder = false)
        : base(criteria)
    {
        AddInclude(x => x.Category!);
        if (withIssue)
            AddInclude(x => x.Issue!);
        if (pageOrder)
            ApplyOrderBy(x => x.PageNumber!);
    }

    // The public article page: /magazine/articles/{slug}.
    public static MagazineArticleWithSpecs BySlug(string slug) => new(
        x => x.Slug == slug && x.Status == MagazineArticleStatus.Published, withIssue: true);

    // The published articles of one issue, in page order.
    public static MagazineArticleWithSpecs ForIssue(Guid issueId) => new(
        x => x.IssueId == issueId && x.Status == MagazineArticleStatus.Published, withIssue: false, pageOrder: true);

    private static Expression<Func<MagazineArticle, bool>> BuildPredicate(MagazineArticleListFilter f) =>
        x => (f.IssueId == null || x.IssueId == f.IssueId)
            && (f.CategoryId == null || x.CategoryId == f.CategoryId)
            && (f.Status == null || x.Status == f.Status)
            && (!f.PublishedOnly || x.Status == MagazineArticleStatus.Published)
            && (f.Search == null || x.Title.Contains(f.Search) || x.Author.Contains(f.Search) || x.Summary!.Contains(f.Search));

    // Any status, with the category: what "activate in real data" copies.
    public static MagazineArticleWithSpecs ById(Guid id) => new(x => x.Id == id, withIssue: false);

    public static MagazineArticleWithSpecs AllForIssue(Guid issueId) => new(x => x.IssueId == issueId, withIssue: false);

    // Lower-case slugs.
    public static MagazineArticleWithSpecs BySlugs(IReadOnlyCollection<string> slugs) =>
        new(x => slugs.Contains(x.Slug.ToLower()), withIssue: false);

    // Is this slug already taken by an article? No includes: the caller only needs to know whether a row matches.
    public static MagazineArticleWithSpecs SlugTaken(string slug) => new(x => x.Slug.ToLower() == slug.ToLower(), withIssue: false);
}

public sealed record MagazineArticleListFilter(Guid? IssueId, Guid? CategoryId, MagazineArticleStatus? Status, bool PublishedOnly, string? Search);

// The only magazine files the public site may read: one that belongs to a published issue (its cover, its PDF, one of
// its page images) or to a published article. A draft's file is not reachable, and neither is anything else's.
public class PublishedMagazineAssetSpecs : BaseSpecification<MagazineIssue>
{
    public PublishedMagazineAssetSpecs(Guid fileId)
        : base(x => x.Status == MagazineIssueStatus.Published
            && (x.CoverFileId == fileId || x.PdfFileId == fileId
                || x.Pages.Any(p => p.ImageFileId == fileId || p.LargeImageFileId == fileId)))
    { }
}

public class PublishedArticleAssetSpecs : BaseSpecification<MagazineArticle>
{
    public PublishedArticleAssetSpecs(Guid fileId)
        : base(x => x.Status == MagazineArticleStatus.Published && x.ImageFileId == fileId)
    { }
}

// Subscribers are looked up by one of their three hashed tokens. Each lookup is a filtered query on an indexed
// column; loading the subscriber table into memory to find one row got slower with every subscriber.
public class MagazineSubscriberWithSpecs : BaseSpecification<MagazineSubscriber>
{
    private MagazineSubscriberWithSpecs(System.Linq.Expressions.Expression<Func<MagazineSubscriber, bool>> criteria)
        : base(criteria)
    {
    }

    public static MagazineSubscriberWithSpecs ByEmailHash(string emailHash) => new(x => x.EmailHash == emailHash);

    public static MagazineSubscriberWithSpecs ByConfirmToken(string tokenHash) => new(x => x.ConfirmTokenHash == tokenHash);

    public static MagazineSubscriberWithSpecs ByUnsubscribeToken(string tokenHash) => new(x => x.UnsubscribeTokenHash == tokenHash);
}

// A slug has to be free before a category or an article can take it. One question per candidate, answered by the
// database, instead of every category and every article loaded to answer it here.
public class MagazineCategoryWithSpecs : BaseSpecification<MagazineCategory>
{
    private MagazineCategoryWithSpecs(System.Linq.Expressions.Expression<Func<MagazineCategory, bool>> criteria)
        : base(criteria)
    {
    }

    public static MagazineCategoryWithSpecs BySlug(string slug) => new(x => x.Slug.ToLower() == slug.ToLower());

    // Lower-case slugs.
    public static MagazineCategoryWithSpecs BySlugs(IReadOnlyCollection<string> slugs) => new(x => slugs.Contains(x.Slug.ToLower()));
}
