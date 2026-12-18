using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.MagazineSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.MagazineService.Dtos;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.MagazineService;

public interface IMagazineService
{
    Task<ServiceResult<IReadOnlyList<MagazineCategoryDto>>> GetCategoriesAsync();
    Task<ServiceResult<MagazineCategoryDto>> CreateCategoryAsync(Guid callerId, UpsertMagazineCategoryDto dto);
    Task<ServiceResult<MagazineCategoryDto>> UpdateCategoryAsync(Guid callerId, Guid id, UpsertMagazineCategoryDto dto);

    Task<ServiceResult<PaginatedResultDto<MagazineIssueProfileDto>>> GetIssuesAsync(MagazineIssueQueryDto query);
    Task<ServiceResult<MagazineIssueDetailsDto>> GetIssueAsync(Guid id);
    Task<ServiceResult<MagazineIssueDetailsDto>> CreateIssueAsync(Guid callerId, CreateMagazineIssueDto dto);
    Task<ServiceResult<MagazineIssueDetailsDto>> UpdateIssueAsync(Guid callerId, Guid id, UpdateMagazineIssueDto dto);
    Task<ServiceResult<MagazineIssueDetailsDto>> ScheduleIssueAsync(Guid callerId, Guid id, ScheduleMagazineIssueDto dto);
    Task<ServiceResult<MagazineIssueDetailsDto>> PublishIssueAsync(Guid callerId, Guid id);
    Task<ServiceResult<MagazineIssueDetailsDto>> SetIssuePagesAsync(Guid callerId, Guid id, SetMagazineIssuePagesDto dto);

    Task<ServiceResult<PaginatedResultDto<MagazineArticleProfileDto>>> GetArticlesAsync(MagazineArticleQueryDto query);
    Task<ServiceResult<MagazineArticleDetailsDto>> GetArticleAsync(Guid id);
    Task<ServiceResult<MagazineArticleProfileDto>> CreateArticleAsync(Guid callerId, CreateMagazineArticleDto dto);
    Task<ServiceResult<MagazineArticleProfileDto>> UpdateArticleAsync(Guid callerId, Guid id, UpdateMagazineArticleDto dto);
    Task<ServiceResult<MagazineArticleProfileDto>> PublishArticleAsync(Guid callerId, Guid id);

    Task<ServiceResult<PublicMagazineHomeDto>> GetPublicHomeAsync();
    Task<ServiceResult<PaginatedResultDto<MagazineIssueProfileDto>>> GetPublicIssuesAsync(int? year, int pageIndex, int pageSize);
    Task<ServiceResult<PublicMagazineIssueDto>> GetPublicIssueAsync(int year, int month);
    Task<ServiceResult<PublicMagazineArticleDto>> GetPublicArticleAsync(string slug);

    // The bytes behind a public magazine URL: only for a file that belongs to published content.
    Task<FileDownload?> OpenPublicAssetAsync(Guid fileId);

    Task<ServiceResult> DeleteCategoryAsync(Guid id);
    Task<ServiceResult> DeleteIssueAsync(Guid id);
    Task<ServiceResult> DeleteArticleAsync(Guid id);
}

// The magazine: issues designed outside and uploaded as a PDF, their page renditions, the articles that get their own
// web page, and the public pages. Reading, downloading and printing are free for everyone.
public partial class MagazineService(
    IUnitOfWork unitOfWork,
    TimeProvider timeProvider,
    IOptions<UrlSettings> urls,
    IStringLocalizer<SharedResource> localizer,
    IFileService files,
    ILogger<MagazineService> logger) : IMagazineService
{
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<IReadOnlyList<MagazineCategoryDto>>> GetCategoriesAsync()
    {
        var categories = await unitOfWork.Repository<MagazineCategory, Guid>().ListAllAsync();
        return ServiceResult<IReadOnlyList<MagazineCategoryDto>>.Ok(
            categories.OrderBy(c => c.Order).ThenBy(c => c.Name).Select(ToCategoryDto).ToList());
    }

    public async Task<ServiceResult<MagazineCategoryDto>> CreateCategoryAsync(Guid callerId, UpsertMagazineCategoryDto dto)
    {
        var slug = await UniqueCategorySlugAsync(dto.Slug ?? Slugify(dto.Name) ?? "category");
        var now = Now;
        var category = new MagazineCategory
        {
            Slug = slug,
            Name = dto.Name.Trim(),
            NameAr = dto.NameAr?.Trim(),
            Order = dto.Order,
            IsActive = dto.IsActive,
            CreatedAt = now,
            UpdatedAt = now,
        };
        await unitOfWork.Repository<MagazineCategory, Guid>().AddAsync(category);
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<MagazineCategoryDto>.Ok(ToCategoryDto(category), localizer["Magazine.CategoryCreated"]);
    }

    public async Task<ServiceResult<MagazineCategoryDto>> UpdateCategoryAsync(Guid callerId, Guid id, UpsertMagazineCategoryDto dto)
    {
        var repo = unitOfWork.Repository<MagazineCategory, Guid>();
        var category = await repo.GetByIdAsync(id);
        if (category is null)
            return ServiceResult<MagazineCategoryDto>.NotFound(localizer["Magazine.CategoryNotFound"], "Magazine.CategoryNotFound");

        category.Name = dto.Name.Trim();
        category.NameAr = dto.NameAr?.Trim();
        category.Order = dto.Order;
        category.IsActive = dto.IsActive;
        category.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<MagazineCategoryDto>.Ok(ToCategoryDto(category), localizer["Magazine.CategoryUpdated"]);
    }

    public async Task<ServiceResult<PaginatedResultDto<MagazineIssueProfileDto>>> GetIssuesAsync(MagazineIssueQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var filter = new MagazineIssueListFilter(
            query.Year,
            ParseOrNull<MagazineIssueStatus>(query.Status),
            PublishedOnly: false,
            query.Search?.Trim());
        var spec = new MagazineIssueWithSpecs(filter, paging);
        var repo = unitOfWork.Repository<MagazineIssue, Guid>();

        var issues = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<MagazineIssueProfileDto>>.Ok(new PaginatedResultDto<MagazineIssueProfileDto>(
            issues.Select(i => ToIssueProfileDto(i)).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<MagazineIssueDetailsDto>> GetIssueAsync(Guid id)
    {
        var issue = await LoadIssueAsync(id);
        return issue is null ? IssueNotFound(id) : ServiceResult<MagazineIssueDetailsDto>.Ok(ToIssueDetailsDto(issue));
    }

    // An issue's cover and PDF must be files uploaded for the magazine: once the issue is published they are served
    // publicly, so an id from another bucket (a certificate, a receipt) would publish that file.
    private async Task<bool> IsIssueFileAsync(Guid? fileId, string contentType) =>
        fileId is null
        || await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(fileId.Value) is { Bucket: FileBucket.Magazine } file
            && file.ContentType.StartsWith(contentType, StringComparison.Ordinal);

    public async Task<ServiceResult<MagazineIssueDetailsDto>> CreateIssueAsync(Guid callerId, CreateMagazineIssueDto dto)
    {
        if (dto.Month is < 1 or > 12)
            return IssueFail(localizer["Magazine.BadMonth"], "Magazine.BadMonth", 400);
        if (dto.Number <= 0 || dto.Year < 2000)
            return IssueFail(localizer["Magazine.BadNumber"], "Magazine.BadNumber", 400);
        if (!await IsIssueFileAsync(dto.CoverFileId, "image/") || !await IsIssueFileAsync(dto.PdfFileId, "application/pdf"))
            return IssueFail(localizer["Magazine.FileInvalid"], "Magazine.FileInvalid", 422);

        var repo = unitOfWork.Repository<MagazineIssue, Guid>();
        var existing = await repo.ListAllWithSpecAsync(new MagazineIssueWithSpecs(
            new MagazineIssueListFilter(dto.Year, null, false, null), new PaginationSpecification { PageIndex = 1, PageSize = 100 }));
        if (existing.Any(i => i.Number == dto.Number))
            return IssueFail(localizer["Magazine.NumberTaken"], "Magazine.NumberTaken", 409);
        if (existing.Any(i => i.Month == dto.Month))
            return IssueFail(localizer["Magazine.MonthTaken"], "Magazine.MonthTaken", 409);

        var now = Now;
        var issue = new MagazineIssue
        {
            Number = dto.Number,
            Year = dto.Year,
            Month = dto.Month,
            Title = dto.Title.Trim(),
            TitleAr = dto.TitleAr?.Trim(),
            CoverTopic = dto.CoverTopic?.Trim(),
            CoverTopicAr = dto.CoverTopicAr?.Trim(),
            CoverFileId = dto.CoverFileId,
            PdfFileId = dto.PdfFileId,
            Status = MagazineIssueStatus.Draft,
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        await repo.AddAsync(issue);
        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Magazine issue {Year}-{Month} created as a draft by {CallerId}", dto.Year, dto.Month, callerId);
        return ServiceResult<MagazineIssueDetailsDto>.Ok(ToIssueDetailsDto(issue), localizer["Magazine.IssueCreated"]);
    }

    public async Task<ServiceResult<MagazineIssueDetailsDto>> UpdateIssueAsync(Guid callerId, Guid id, UpdateMagazineIssueDto dto)
    {
        var issue = await LoadIssueAsync(id);
        if (issue is null)
            return IssueNotFound(id);
        if (issue.Status == MagazineIssueStatus.Published)
            return IssueFail(localizer["Magazine.IssuePublished"], "Magazine.IssuePublished", 409);
        if (!await IsIssueFileAsync(dto.CoverFileId, "image/") || !await IsIssueFileAsync(dto.PdfFileId, "application/pdf"))
            return IssueFail(localizer["Magazine.FileInvalid"], "Magazine.FileInvalid", 422);

        issue.Title = dto.Title?.Trim() ?? issue.Title;
        issue.TitleAr = dto.TitleAr?.Trim() ?? issue.TitleAr;
        issue.CoverTopic = dto.CoverTopic?.Trim() ?? issue.CoverTopic;
        issue.CoverTopicAr = dto.CoverTopicAr?.Trim() ?? issue.CoverTopicAr;
        issue.CoverFileId = dto.CoverFileId ?? issue.CoverFileId;
        issue.PdfFileId = dto.PdfFileId ?? issue.PdfFileId;
        issue.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<MagazineIssueDetailsDto>.Ok(ToIssueDetailsDto(issue), localizer["Magazine.IssueUpdated"]);
    }

    public async Task<ServiceResult<MagazineIssueDetailsDto>> ScheduleIssueAsync(Guid callerId, Guid id, ScheduleMagazineIssueDto dto)
    {
        var issue = await LoadIssueAsync(id);
        if (issue is null)
            return IssueNotFound(id);
        if (issue.Status == MagazineIssueStatus.Published)
            return IssueFail(localizer["Magazine.IssuePublished"], "Magazine.IssuePublished", 409);
        if (issue.PdfFileId is null)
            return IssueFail(localizer["Magazine.PdfMissing"], "Magazine.PdfMissing", 409);

        var scheduled = ToUtc(dto.ScheduledAt);
        if (scheduled <= Now)
            return IssueFail(localizer["Magazine.ScheduleInPast"], "Magazine.ScheduleInPast", 400);

        issue.ScheduledAt = scheduled;
        issue.Status = MagazineIssueStatus.Scheduled;
        issue.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Magazine issue {IssueId} scheduled for {ScheduledAt:u} by {CallerId}", id, scheduled, callerId);
        return ServiceResult<MagazineIssueDetailsDto>.Ok(ToIssueDetailsDto(issue), localizer["Magazine.IssueScheduled"]);
    }

    public async Task<ServiceResult<MagazineIssueDetailsDto>> PublishIssueAsync(Guid callerId, Guid id)
    {
        var issue = await LoadIssueAsync(id);
        if (issue is null)
            return IssueNotFound(id);
        if (issue.Status == MagazineIssueStatus.Published)
            return IssueFail(localizer["Magazine.IssuePublished"], "Magazine.IssuePublished", 409);
        if (issue.PdfFileId is null)
            return IssueFail(localizer["Magazine.PdfMissing"], "Magazine.PdfMissing", 409);

        var now = Now;
        issue.Status = MagazineIssueStatus.Published;
        issue.PublishedAt = now;
        issue.UpdatedAt = now;
        issue.RowVersion = Guid.NewGuid().ToByteArray();

        // The issue's articles go live with it; a scheduled article stays a draft until its own publish.
        foreach (var article in issue.Articles.Where(a => a.Status == MagazineArticleStatus.Draft))
        {
            article.Status = MagazineArticleStatus.Published;
            article.PublishedAt = now;
            article.UpdatedAt = now;
        }

        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Magazine issue {Year}-{Month} published by {CallerId}", issue.Year, issue.Month, callerId);
        return ServiceResult<MagazineIssueDetailsDto>.Ok(ToIssueDetailsDto(issue), localizer["Magazine.IssuePublishedNow"]);
    }

    public async Task<ServiceResult<MagazineIssueDetailsDto>> SetIssuePagesAsync(Guid callerId, Guid id, SetMagazineIssuePagesDto dto)
    {
        var issue = await LoadIssueAsync(id);
        if (issue is null)
            return IssueNotFound(id);
        if (dto.Pages.Count == 0)
            return IssueFail(localizer["Magazine.PagesEmpty"], "Magazine.PagesEmpty", 400);
        if (dto.Pages.Select(p => p.PageNumber).Distinct().Count() != dto.Pages.Count)
            return IssueFail(localizer["Magazine.PagesDuplicate"], "Magazine.PagesDuplicate", 400);

        // The worker sends the whole issue's renditions at once; a re-run replaces them.
        issue.Pages.Clear();
        foreach (var page in dto.Pages.OrderBy(p => p.PageNumber))
        {
            issue.Pages.Add(new MagazineIssuePage
            {
                IssueId = issue.Id,
                PageNumber = page.PageNumber,
                ImageFileId = page.ImageFileId,
                LargeImageFileId = page.LargeImageFileId,
                Text = page.Text,
            });
        }

        issue.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<MagazineIssueDetailsDto>.Ok(ToIssueDetailsDto(issue), localizer["Magazine.PagesStored"]);
    }

    public async Task<ServiceResult<PaginatedResultDto<MagazineArticleProfileDto>>> GetArticlesAsync(MagazineArticleQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var filter = new MagazineArticleListFilter(
            query.IssueId, query.CategoryId, ParseOrNull<MagazineArticleStatus>(query.Status), false, query.Search?.Trim());
        var spec = new MagazineArticleWithSpecs(filter, paging);
        var repo = unitOfWork.Repository<MagazineArticle, Guid>();

        var articles = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<MagazineArticleProfileDto>>.Ok(new PaginatedResultDto<MagazineArticleProfileDto>(
            articles.Select(ToArticleProfileDto).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<MagazineArticleDetailsDto>> GetArticleAsync(Guid id)
    {
        var article = await unitOfWork.Repository<MagazineArticle, Guid>().GetByIdWithSpecAsync(new MagazineArticleWithSpecs(id));
        if (article is null)
            return ServiceResult<MagazineArticleDetailsDto>.NotFound(localizer["Magazine.ArticleNotFound"], "Magazine.ArticleNotFound");

        var row = ToArticleProfileDto(article);
        return ServiceResult<MagazineArticleDetailsDto>.Ok(new MagazineArticleDetailsDto
        {
            Id = row.Id, Slug = row.Slug, Title = row.Title, TitleAr = row.TitleAr, Author = row.Author,
            CategoryId = row.CategoryId, CategoryName = row.CategoryName, IssueId = row.IssueId, IssueRef = row.IssueRef,
            PageNumber = row.PageNumber, Status = row.Status, PublishedAt = row.PublishedAt,
            Summary = article.Summary, SummaryAr = article.SummaryAr, BodyHtml = article.BodyHtml, BodyHtmlAr = article.BodyHtmlAr,
        });
    }

    public async Task<ServiceResult<MagazineArticleProfileDto>> CreateArticleAsync(Guid callerId, CreateMagazineArticleDto dto)
    {
        var category = dto.CategoryId is { } categoryId
            ? await unitOfWork.Repository<MagazineCategory, Guid>().GetByIdAsync(categoryId)
            : null;
        if (dto.CategoryId is not null && category is null)
            return ServiceResult<MagazineArticleProfileDto>.Fail(localizer["Magazine.CategoryNotFound"], "Magazine.CategoryNotFound", 404);

        var issue = dto.IssueId is { } issueId ? await LoadIssueAsync(issueId) : null;
        if (dto.IssueId is not null && issue is null)
            return ServiceResult<MagazineArticleProfileDto>.Fail(localizer["Magazine.IssueNotFound"], "Magazine.IssueNotFound", 404);

        var slug = await UniqueArticleSlugAsync(dto.Slug ?? Slugify(dto.Title) ?? "article");
        var now = Now;
        var article = new MagazineArticle
        {
            IssueId = issue?.Id,
            CategoryId = category?.Id,
            Slug = slug,
            Title = dto.Title.Trim(),
            TitleAr = dto.TitleAr?.Trim(),
            Author = dto.Author.Trim(),
            Summary = dto.Summary?.Trim(),
            SummaryAr = dto.SummaryAr?.Trim(),
            BodyHtml = ArticleHtml.Clean(dto.BodyHtml),
            BodyHtmlAr = ArticleHtml.Clean(dto.BodyHtmlAr),
            ImageFileId = dto.ImageFileId,
            PageNumber = dto.PageNumber,
            Status = MagazineArticleStatus.Draft,
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        await unitOfWork.Repository<MagazineArticle, Guid>().AddAsync(article);
        await unitOfWork.SaveChangesAsync();
        article.Category = category;
        article.Issue = issue;
        return ServiceResult<MagazineArticleProfileDto>.Ok(ToArticleProfileDto(article), localizer["Magazine.ArticleCreated"]);
    }

    public async Task<ServiceResult<MagazineArticleProfileDto>> UpdateArticleAsync(Guid callerId, Guid id, UpdateMagazineArticleDto dto)
    {
        var article = await unitOfWork.Repository<MagazineArticle, Guid>().GetByIdWithSpecAsync(new MagazineArticleWithSpecs(id));
        if (article is null)
            return ServiceResult<MagazineArticleProfileDto>.NotFound(localizer["Magazine.ArticleNotFound"], "Magazine.ArticleNotFound");

        if (dto.CategoryId is { } categoryId)
        {
            var category = await unitOfWork.Repository<MagazineCategory, Guid>().GetByIdAsync(categoryId);
            if (category is null)
                return ServiceResult<MagazineArticleProfileDto>.Fail(localizer["Magazine.CategoryNotFound"], "Magazine.CategoryNotFound", 404);
            article.CategoryId = category.Id;
            article.Category = category;
        }

        if (dto.IssueId is { } issueId)
        {
            var issue = await LoadIssueAsync(issueId);
            if (issue is null)
                return ServiceResult<MagazineArticleProfileDto>.Fail(localizer["Magazine.IssueNotFound"], "Magazine.IssueNotFound", 404);
            article.IssueId = issue.Id;
            article.Issue = issue;
        }

        article.Title = dto.Title?.Trim() ?? article.Title;
        article.TitleAr = dto.TitleAr?.Trim() ?? article.TitleAr;
        article.Author = dto.Author?.Trim() ?? article.Author;
        article.Summary = dto.Summary?.Trim() ?? article.Summary;
        article.SummaryAr = dto.SummaryAr?.Trim() ?? article.SummaryAr;
        article.BodyHtml = ArticleHtml.Clean(dto.BodyHtml) ?? article.BodyHtml;
        article.BodyHtmlAr = ArticleHtml.Clean(dto.BodyHtmlAr) ?? article.BodyHtmlAr;
        article.ImageFileId = dto.ImageFileId ?? article.ImageFileId;
        article.PageNumber = dto.PageNumber ?? article.PageNumber;
        article.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<MagazineArticleProfileDto>.Ok(ToArticleProfileDto(article), localizer["Magazine.ArticleUpdated"]);
    }

    public async Task<ServiceResult<MagazineArticleProfileDto>> PublishArticleAsync(Guid callerId, Guid id)
    {
        var article = await unitOfWork.Repository<MagazineArticle, Guid>().GetByIdWithSpecAsync(new MagazineArticleWithSpecs(id));
        if (article is null)
            return ServiceResult<MagazineArticleProfileDto>.NotFound(localizer["Magazine.ArticleNotFound"], "Magazine.ArticleNotFound");
        if (article.Status == MagazineArticleStatus.Published)
            return ServiceResult<MagazineArticleProfileDto>.Fail(localizer["Magazine.ArticlePublished"], "Magazine.ArticlePublished", 409);

        var now = Now;
        article.Status = MagazineArticleStatus.Published;
        article.PublishedAt = now;
        article.UpdatedAt = now;
        article.RowVersion = Guid.NewGuid().ToByteArray();
        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Magazine article {Slug} published by {CallerId}", article.Slug, callerId);
        return ServiceResult<MagazineArticleProfileDto>.Ok(ToArticleProfileDto(article), localizer["Magazine.ArticlePublishedNow"]);
    }

    public async Task<ServiceResult<PublicMagazineHomeDto>> GetPublicHomeAsync()
    {
        var latest = await unitOfWork.Repository<MagazineIssue, Guid>().GetByIdWithSpecAsync(MagazineIssueWithSpecs.LatestPublished());
        var articles = await unitOfWork.Repository<MagazineArticle, Guid>().ListAllWithSpecAsync(
            new MagazineArticleWithSpecs(new MagazineArticleListFilter(null, null, MagazineArticleStatus.Published, true, null),
                new PaginationSpecification { PageIndex = 1, PageSize = 6 }));
        var categories = await unitOfWork.Repository<MagazineCategory, Guid>().ListAllAsync();
        var issues = await unitOfWork.Repository<MagazineIssue, Guid>().ListAllWithSpecAsync(
            new MagazineIssueWithSpecs(new MagazineIssueListFilter(null, null, true, null),
                new PaginationSpecification { PageIndex = 1, PageSize = 12 }));

        return ServiceResult<PublicMagazineHomeDto>.Ok(new PublicMagazineHomeDto
        {
            LatestIssue = latest is null ? null : ToPublicIssueDto(latest, includePages: false),
            LatestArticles = articles.Select(ToArticleProfileDto).ToList(),
            Categories = categories.Where(c => c.IsActive).OrderBy(c => c.Order).Select(ToCategoryDto).ToList(),
            RecentIssues = issues.Select(ToIssueProfileDto).ToList(),
        });
    }

    public async Task<ServiceResult<PaginatedResultDto<MagazineIssueProfileDto>>> GetPublicIssuesAsync(int? year, int pageIndex, int pageSize)
    {
        var paging = new PaginationSpecification { PageIndex = Math.Max(1, pageIndex), PageSize = Math.Clamp(pageSize, 1, 50) };
        var spec = new MagazineIssueWithSpecs(new MagazineIssueListFilter(year, null, true, null), paging);
        var repo = unitOfWork.Repository<MagazineIssue, Guid>();
        var issues = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<MagazineIssueProfileDto>>.Ok(new PaginatedResultDto<MagazineIssueProfileDto>(
            issues.Select(ToIssueProfileDto).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<PublicMagazineIssueDto>> GetPublicIssueAsync(int year, int month)
    {
        var issue = await unitOfWork.Repository<MagazineIssue, Guid>().GetByIdWithSpecAsync(new MagazineIssueWithSpecs(year, month));
        if (issue is null)
            return ServiceResult<PublicMagazineIssueDto>.NotFound(localizer["Magazine.IssueNotFound"], "Magazine.IssueNotFound");

        issue.Articles = issue.Articles.Where(a => a.Status == MagazineArticleStatus.Published).OrderBy(a => a.PageNumber).ToList();
        return ServiceResult<PublicMagazineIssueDto>.Ok(ToPublicIssueDto(issue, includePages: true));
    }

    public async Task<ServiceResult<PublicMagazineArticleDto>> GetPublicArticleAsync(string slug)
    {
        var article = await unitOfWork.Repository<MagazineArticle, Guid>()
            .GetByIdWithSpecAsync(MagazineArticleWithSpecs.BySlug(slug.Trim().ToLowerInvariant()));
        if (article is null)
            return ServiceResult<PublicMagazineArticleDto>.NotFound(localizer["Magazine.ArticleNotFound"], "Magazine.ArticleNotFound");

        return ServiceResult<PublicMagazineArticleDto>.Ok(new PublicMagazineArticleDto
        {
            Slug = article.Slug,
            Title = article.Title,
            TitleAr = article.TitleAr,
            Author = article.Author,
            Summary = article.Summary,
            SummaryAr = article.SummaryAr,
            BodyHtml = article.BodyHtml,
            BodyHtmlAr = article.BodyHtmlAr,
            ImageUrl = FileUrl(article.ImageFileId),
            CategoryName = article.Category?.Name,
            CategoryNameAr = article.Category?.NameAr,
            PageNumber = article.PageNumber,
            PublishedAt = article.PublishedAt,
            Issue = article.Issue is null ? null : new PublicMagazineIssueRefDto
            {
                Number = article.Issue.Number,
                Year = article.Issue.Year,
                Month = article.Issue.Month,
                Title = article.Issue.Title,
                ReadUrl = urls.Value.SiteLink($"magazine/issues/{article.Issue.Year}-{article.Issue.Month:00}/read#p={article.PageNumber ?? 1}"),
            },
        });
    }

    private Task<MagazineIssue?> LoadIssueAsync(Guid id) =>
        unitOfWork.Repository<MagazineIssue, Guid>().GetByIdWithSpecAsync(new MagazineIssueWithSpecs(id));

    private static MagazineCategoryDto ToCategoryDto(MagazineCategory category) => new()
    {
        Id = category.Id,
        Slug = category.Slug,
        Name = category.Name,
        NameAr = category.NameAr,
        Order = category.Order,
        IsActive = category.IsActive,
    };

    private MagazineIssueProfileDto ToIssueProfileDto(MagazineIssue issue) => new()
    {
        Id = issue.Id,
        Number = issue.Number,
        Year = issue.Year,
        Month = issue.Month,
        Title = issue.Title,
        TitleAr = issue.TitleAr,
        CoverTopic = issue.CoverTopic,
        Status = issue.Status.ToString(),
        ScheduledAt = issue.ScheduledAt,
        PublishedAt = issue.PublishedAt,
        CoverFileId = issue.CoverFileId,
        PdfFileId = issue.PdfFileId,
        PageCount = issue.Pages.Count,
        ArticleCount = issue.Articles.Count,
    };

    private MagazineIssueDetailsDto ToIssueDetailsDto(MagazineIssue issue) => new()
    {
        Id = issue.Id,
        Number = issue.Number,
        Year = issue.Year,
        Month = issue.Month,
        Title = issue.Title,
        TitleAr = issue.TitleAr,
        CoverTopic = issue.CoverTopic,
        Status = issue.Status.ToString(),
        ScheduledAt = issue.ScheduledAt,
        PublishedAt = issue.PublishedAt,
        CoverFileId = issue.CoverFileId,
        PdfFileId = issue.PdfFileId,
        PageCount = issue.Pages.Count,
        ArticleCount = issue.Articles.Count,
        Pages = issue.Pages.OrderBy(p => p.PageNumber).Select(p => new MagazineIssuePageDto
        {
            PageNumber = p.PageNumber,
            ImageFileId = p.ImageFileId,
            LargeImageFileId = p.LargeImageFileId,
            Text = p.Text,
        }).ToList(),
        Articles = issue.Articles.OrderBy(a => a.PageNumber).Select(ToArticleProfileDto).ToList(),
    };

    private MagazineArticleProfileDto ToArticleProfileDto(MagazineArticle article) => new()
    {
        Id = article.Id,
        Slug = article.Slug,
        Title = article.Title,
        TitleAr = article.TitleAr,
        Author = article.Author,
        CategoryId = article.CategoryId,
        CategoryName = article.Category?.Name,
        IssueId = article.IssueId,
        IssueRef = article.Issue is null ? null : $"{article.Issue.Year}-{article.Issue.Month:00}",
        PageNumber = article.PageNumber,
        Status = article.Status.ToString(),
        PublishedAt = article.PublishedAt,
    };

    private PublicMagazineIssueDto ToPublicIssueDto(MagazineIssue issue, bool includePages) => new()
    {
        Number = issue.Number,
        Year = issue.Year,
        Month = issue.Month,
        Title = issue.Title,
        TitleAr = issue.TitleAr,
        CoverTopic = issue.CoverTopic,
        CoverTopicAr = issue.CoverTopicAr,
        CoverUrl = FileUrl(issue.CoverFileId),
        PdfUrl = FileUrl(issue.PdfFileId),
        PublishedAt = issue.PublishedAt,
        ReadUrl = urls.Value.SiteLink($"magazine/issues/{issue.Year}-{issue.Month:00}/read"),
        Pages = includePages
            ? issue.Pages.OrderBy(p => p.PageNumber).Select(p => new PublicMagazinePageDto
            {
                PageNumber = p.PageNumber,
                ImageUrl = FileUrl(p.ImageFileId),
                LargeImageUrl = FileUrl(p.LargeImageFileId),
                Text = p.Text,
            }).ToList()
            : [],
        Articles = issue.Articles.Where(a => a.Status == MagazineArticleStatus.Published)
            .OrderBy(a => a.PageNumber).Select(ToArticleProfileDto).ToList(),
    };

    // Public magazine files are read through the API's own public asset endpoint: the dashboard's file route needs a
    // signed-in user, and a reader has none.
    private string? FileUrl(Guid? fileId) =>
        fileId is null ? null : $"{urls.Value.Api.TrimEnd('/')}/api/v1/public/magazine/assets/{fileId}";

    public async Task<FileDownload?> OpenPublicAssetAsync(Guid fileId)
    {
        var issue = await unitOfWork.Repository<MagazineIssue, Guid>()
            .GetByIdWithSpecAsync(new PublishedMagazineAssetSpecs(fileId));
        if (issue is null)
        {
            var article = await unitOfWork.Repository<MagazineArticle, Guid>()
                .GetByIdWithSpecAsync(new PublishedArticleAssetSpecs(fileId));
            if (article is null)
            {
                logger.LogWarning("Refused a public read of file {FileId}: it belongs to no published magazine content", fileId);
                return null;
            }
        }

        return await files.OpenTrustedAsync(fileId);
    }

    // The dashboard sends Cairo wall-clock time; everything stored is UTC.
    private static DateTime ToUtc(DateTime localCairo)
    {
        var zone = TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo");
        var unspecified = DateTime.SpecifyKind(localCairo, DateTimeKind.Unspecified);
        return TimeZoneInfo.ConvertTimeToUtc(unspecified, zone);
    }

    // Asking the database whether one slug is taken, rather than loading every category and every article on each
    // save. Usually one question; a second only when the first answer is yes.
    private async Task<string> UniqueCategorySlugAsync(string candidate)
    {
        var baseSlug = Slugify(candidate) ?? "category";
        var repo = unitOfWork.Repository<MagazineCategory, Guid>();
        for (var i = 1; ; i++)
        {
            var slug = i == 1 ? baseSlug : $"{baseSlug}-{i}";
            if (await repo.CountWithSpecAsync(MagazineCategoryWithSpecs.BySlug(slug)) == 0)
                return slug;
        }
    }

    private async Task<string> UniqueArticleSlugAsync(string candidate)
    {
        var baseSlug = Slugify(candidate) ?? "article";
        var repo = unitOfWork.Repository<MagazineArticle, Guid>();
        for (var i = 1; ; i++)
        {
            var slug = i == 1 ? baseSlug : $"{baseSlug}-{i}";
            if (await repo.CountWithSpecAsync(MagazineArticleWithSpecs.SlugTaken(slug)) == 0)
                return slug;
        }
    }

    // A URL-safe slug. An Arabic-only title has no ASCII letters, so the caller falls back to a stable word.
    private static string? Slugify(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return null;

        var normalized = value.Normalize(NormalizationForm.FormKD);
        var builder = new StringBuilder();
        foreach (var ch in normalized)
        {
            if (ch < 128 && char.IsLetterOrDigit(ch))
                builder.Append(char.ToLowerInvariant(ch));
            else if (builder.Length > 0 && builder[^1] != '-')
                builder.Append('-');
        }

        var slug = Dashes().Replace(builder.ToString(), "-").Trim('-');
        return slug.Length == 0 ? null : slug[..Math.Min(slug.Length, 120)];
    }

    [GeneratedRegex("-{2,}")]
    private static partial Regex Dashes();

    private static TEnum? ParseOrNull<TEnum>(string? value) where TEnum : struct, Enum =>
        Enum.TryParse<TEnum>(value, ignoreCase: true, out var parsed) ? parsed : null;

    private ServiceResult<MagazineIssueDetailsDto> IssueNotFound(Guid id)
    {
        logger.LogWarning("Magazine issue {IssueId} not found", id);
        return ServiceResult<MagazineIssueDetailsDto>.NotFound(localizer["Magazine.IssueNotFound"], "Magazine.IssueNotFound");
    }

    private ServiceResult<MagazineIssueDetailsDto> IssueFail(string message, string errorCode, int statusCode) =>
        ServiceResult<MagazineIssueDetailsDto>.Fail(message, errorCode, statusCode);

    // Articles in the category keep their place without it (SetNull).
    public async Task<ServiceResult> DeleteCategoryAsync(Guid id) =>
        await unitOfWork.DeleteAsync(await unitOfWork.Repository<MagazineCategory, Guid>().GetByIdAsync(id), "Magazine.CategoryNotFound", localizer);

    // A published issue is on the public site and stays; an unpublished one takes its pages, and its articles stay.
    public async Task<ServiceResult> DeleteIssueAsync(Guid id)
    {
        var issue = await unitOfWork.Repository<MagazineIssue, Guid>().GetByIdAsync(id);
        return await unitOfWork.DeleteAsync(issue, "Magazine.IssueNotFound", localizer, issue?.Status != MagazineIssueStatus.Published);
    }

    public async Task<ServiceResult> DeleteArticleAsync(Guid id)
    {
        var article = await unitOfWork.Repository<MagazineArticle, Guid>().GetByIdAsync(id);
        return await unitOfWork.DeleteAsync(article, "Magazine.ArticleNotFound", localizer, article?.Status == MagazineArticleStatus.Draft);
    }
}
