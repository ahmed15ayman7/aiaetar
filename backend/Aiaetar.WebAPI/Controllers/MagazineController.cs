using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.MagazineService;
using Aiaetar.Services.Services.MagazineService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The magazine dashboard: categories, issues and their articles. Reading the magazine is public; preparing it and
// publishing it are the magazine permissions.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/magazine")]
public class MagazineController(IMagazineService magazine, IFileService fileService) : ControllerBase
{
    // A cover (JPEG or PNG) or an issue PDF is uploaded here first, then its id is sent with the issue.
    [HttpPost("files")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status413PayloadTooLarge)]
    [ProducesResponseType(StatusCodes.Status415UnsupportedMediaType)]
    public async Task<IActionResult> UploadFile(IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<StoredFileDto>(await fileService.UploadAsync(FileBucket.Magazine, content, file.FileName, User.GetUserId()));
    }

    [HttpGet("categories")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCategories() =>
        new ResultActionResult<IReadOnlyList<MagazineCategoryDto>>(await magazine.GetCategoriesAsync());

    [HttpPost("categories")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> CreateCategory([FromBody] UpsertMagazineCategoryDto dto) =>
        new ResultActionResult<MagazineCategoryDto>(await magazine.CreateCategoryAsync(User.GetUserId(), dto));

    [HttpPut("categories/{id:guid}")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateCategory(Guid id, [FromBody] UpsertMagazineCategoryDto dto) =>
        new ResultActionResult<MagazineCategoryDto>(await magazine.UpdateCategoryAsync(User.GetUserId(), id, dto));

    [HttpGet("issues")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetIssues([FromQuery] MagazineIssueQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<MagazineIssueProfileDto>>(await magazine.GetIssuesAsync(query));

    [HttpGet("issues/{id:guid}")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetIssue(Guid id) =>
        new ResultActionResult<MagazineIssueDetailsDto>(await magazine.GetIssueAsync(id));

    [HttpPost("issues")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateIssue([FromBody] CreateMagazineIssueDto dto) =>
        new ResultActionResult<MagazineIssueDetailsDto>(await magazine.CreateIssueAsync(User.GetUserId(), dto));

    [HttpPut("issues/{id:guid}")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateIssue(Guid id, [FromBody] UpdateMagazineIssueDto dto) =>
        new ResultActionResult<MagazineIssueDetailsDto>(await magazine.UpdateIssueAsync(User.GetUserId(), id, dto));

    // The page renditions the reader uses, sent by the worker after it processes the uploaded PDF.
    [HttpPut("issues/{id:guid}/pages")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SetPages(Guid id, [FromBody] SetMagazineIssuePagesDto dto) =>
        new ResultActionResult<MagazineIssueDetailsDto>(await magazine.SetIssuePagesAsync(User.GetUserId(), id, dto));

    [HttpPost("issues/{id:guid}/schedule")]
    [Authorize(Policy = Permissions.MagazinePublish)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ScheduleIssue(Guid id, [FromBody] ScheduleMagazineIssueDto dto) =>
        new ResultActionResult<MagazineIssueDetailsDto>(await magazine.ScheduleIssueAsync(User.GetUserId(), id, dto));

    [HttpPost("issues/{id:guid}/publish")]
    [Authorize(Policy = Permissions.MagazinePublish)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> PublishIssue(Guid id) =>
        new ResultActionResult<MagazineIssueDetailsDto>(await magazine.PublishIssueAsync(User.GetUserId(), id));

    [HttpGet("articles")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetArticles([FromQuery] MagazineArticleQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<MagazineArticleProfileDto>>(await magazine.GetArticlesAsync(query));

    [HttpGet("articles/{id:guid}")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetArticle(Guid id) =>
        new ResultActionResult<MagazineArticleDetailsDto>(await magazine.GetArticleAsync(id));

    [HttpPost("articles")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> CreateArticle([FromBody] CreateMagazineArticleDto dto) =>
        new ResultActionResult<MagazineArticleProfileDto>(await magazine.CreateArticleAsync(User.GetUserId(), dto));

    [HttpPut("articles/{id:guid}")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateArticle(Guid id, [FromBody] UpdateMagazineArticleDto dto) =>
        new ResultActionResult<MagazineArticleProfileDto>(await magazine.UpdateArticleAsync(User.GetUserId(), id, dto));

    [HttpPost("articles/{id:guid}/publish")]
    [Authorize(Policy = Permissions.MagazinePublish)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> PublishArticle(Guid id) =>
        new ResultActionResult<MagazineArticleProfileDto>(await magazine.PublishArticleAsync(User.GetUserId(), id));

    [HttpDelete("categories/{id:guid}")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteCategory(Guid id) =>
        new ResultActionResult(await magazine.DeleteCategoryAsync(id));

    [HttpDelete("issues/{id:guid}")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteIssue(Guid id) =>
        new ResultActionResult(await magazine.DeleteIssueAsync(id));

    [HttpDelete("articles/{id:guid}")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteArticle(Guid id) =>
        new ResultActionResult(await magazine.DeleteArticleAsync(id));
}
