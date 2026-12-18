namespace Aiaetar.Services.Services.MagazineService.Dtos;

public class MagazineCategoryDto
{
    public Guid Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? NameAr { get; set; }
    public int Order { get; set; }
    public bool IsActive { get; set; }
}

public class UpsertMagazineCategoryDto
{
    public string? Slug { get; set; }
    public required string Name { get; set; }
    public string? NameAr { get; set; }
    public int Order { get; set; }
    public bool IsActive { get; set; } = true;
}

public class MagazineIssueQueryDto
{
    public int? Year { get; set; }
    public string? Status { get; set; }
    public string? Search { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public class CreateMagazineIssueDto
{
    public int Number { get; set; }
    public int Year { get; set; }
    public int Month { get; set; }
    public required string Title { get; set; }
    public string? TitleAr { get; set; }
    public string? CoverTopic { get; set; }
    public string? CoverTopicAr { get; set; }
    public Guid? CoverFileId { get; set; }
    public Guid? PdfFileId { get; set; }
}

public class UpdateMagazineIssueDto
{
    public string? Title { get; set; }
    public string? TitleAr { get; set; }
    public string? CoverTopic { get; set; }
    public string? CoverTopicAr { get; set; }
    public Guid? CoverFileId { get; set; }
    public Guid? PdfFileId { get; set; }
}

public class ScheduleMagazineIssueDto
{
    // Local Cairo wall-clock time, as the dashboard shows it.
    public DateTime ScheduledAt { get; set; }
}

public class MagazineIssuePageDto
{
    public int PageNumber { get; set; }
    public Guid? ImageFileId { get; set; }
    public Guid? LargeImageFileId { get; set; }
    public string? Text { get; set; }
}

// What the worker sends after it has rendered the uploaded PDF into page images and text.
public class SetMagazineIssuePagesDto
{
    public required IReadOnlyList<MagazineIssuePageDto> Pages { get; set; }
}

public class MagazineIssueProfileDto
{
    public Guid Id { get; set; }
    public int Number { get; set; }
    public int Year { get; set; }
    public int Month { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? TitleAr { get; set; }
    public string? CoverTopic { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? ScheduledAt { get; set; }
    public DateTime? PublishedAt { get; set; }
    public Guid? CoverFileId { get; set; }
    public Guid? PdfFileId { get; set; }
    public int PageCount { get; set; }
    public int ArticleCount { get; set; }
}

public class MagazineIssueDetailsDto : MagazineIssueProfileDto
{
    public required IReadOnlyList<MagazineIssuePageDto> Pages { get; set; }
    public required IReadOnlyList<MagazineArticleProfileDto> Articles { get; set; }
}

public class MagazineArticleQueryDto
{
    public Guid? IssueId { get; set; }
    public Guid? CategoryId { get; set; }
    public string? Status { get; set; }
    public string? Search { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public class CreateMagazineArticleDto
{
    public Guid? IssueId { get; set; }
    public Guid? CategoryId { get; set; }
    public string? Slug { get; set; }
    public required string Title { get; set; }
    public string? TitleAr { get; set; }
    public required string Author { get; set; }
    public string? Summary { get; set; }
    public string? SummaryAr { get; set; }
    public string? BodyHtml { get; set; }
    public string? BodyHtmlAr { get; set; }
    public Guid? ImageFileId { get; set; }
    public int? PageNumber { get; set; }
}

public class UpdateMagazineArticleDto
{
    public Guid? IssueId { get; set; }
    public Guid? CategoryId { get; set; }
    public string? Title { get; set; }
    public string? TitleAr { get; set; }
    public string? Author { get; set; }
    public string? Summary { get; set; }
    public string? SummaryAr { get; set; }
    public string? BodyHtml { get; set; }
    public string? BodyHtmlAr { get; set; }
    public Guid? ImageFileId { get; set; }
    public int? PageNumber { get; set; }
}

public class MagazineArticleProfileDto
{
    public Guid Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? TitleAr { get; set; }
    public string Author { get; set; } = string.Empty;
    public Guid? CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public Guid? IssueId { get; set; }
    public string? IssueRef { get; set; }
    public int? PageNumber { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? PublishedAt { get; set; }
}

// The single article the admin opens to edit: the row plus the text the list leaves out.
public class MagazineArticleDetailsDto : MagazineArticleProfileDto
{
    public string? Summary { get; set; }
    public string? SummaryAr { get; set; }
    public string? BodyHtml { get; set; }
    public string? BodyHtmlAr { get; set; }
}

public class PublicMagazineArticleDto
{
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? TitleAr { get; set; }
    public string Author { get; set; } = string.Empty;
    public string? Summary { get; set; }
    public string? SummaryAr { get; set; }
    public string? BodyHtml { get; set; }
    public string? BodyHtmlAr { get; set; }
    public string? ImageUrl { get; set; }
    public string? CategoryName { get; set; }
    public string? CategoryNameAr { get; set; }
    public int? PageNumber { get; set; }
    public DateTime? PublishedAt { get; set; }
    public PublicMagazineIssueRefDto? Issue { get; set; }
}

public class PublicMagazineIssueRefDto
{
    public int Number { get; set; }
    public int Year { get; set; }
    public int Month { get; set; }
    public string Title { get; set; } = string.Empty;
    public string ReadUrl { get; set; } = string.Empty;
}

public class PublicMagazineIssueDto
{
    public int Number { get; set; }
    public int Year { get; set; }
    public int Month { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? TitleAr { get; set; }
    public string? CoverTopic { get; set; }
    public string? CoverTopicAr { get; set; }
    public string? CoverUrl { get; set; }
    public string? PdfUrl { get; set; }
    public DateTime? PublishedAt { get; set; }
    public string ReadUrl { get; set; } = string.Empty;
    public required IReadOnlyList<PublicMagazinePageDto> Pages { get; set; }
    public required IReadOnlyList<MagazineArticleProfileDto> Articles { get; set; }
}

public class PublicMagazinePageDto
{
    public int PageNumber { get; set; }
    public string? ImageUrl { get; set; }
    public string? LargeImageUrl { get; set; }
    public string? Text { get; set; }
}

public class PublicMagazineHomeDto
{
    public PublicMagazineIssueDto? LatestIssue { get; set; }
    public required IReadOnlyList<MagazineArticleProfileDto> LatestArticles { get; set; }
    public required IReadOnlyList<MagazineCategoryDto> Categories { get; set; }
    public required IReadOnlyList<MagazineIssueProfileDto> RecentIssues { get; set; }
}
