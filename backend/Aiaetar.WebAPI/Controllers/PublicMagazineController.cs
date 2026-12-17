using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.MagazineService;
using Aiaetar.Services.Services.MagazineService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The magazine on the public site: reading, downloading and printing are free for everyone, so none of this asks
// for an account. Only published issues and published articles are reachable here.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/magazine")]
[AllowAnonymous]
[NoIndex]
public class PublicMagazineController(IMagazineService magazine) : ControllerBase
{
    // /magazine: the latest cover, the newest articles, the library, the categories.
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetHome() =>
        new ResultActionResult<PublicMagazineHomeDto>(await magazine.GetPublicHomeAsync());

    // /magazine/issues: the covers, newest first, filtered by year.
    [HttpGet("issues")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetIssues([FromQuery] int? year, [FromQuery] int pageIndex = 1, [FromQuery] int pageSize = 12) =>
        new ResultActionResult<PaginatedResultDto<MagazineIssueProfileDto>>(
            await magazine.GetPublicIssuesAsync(year, pageIndex, pageSize));

    // /magazine/issues/2026-12
    [HttpGet("issues/{year:int}-{month:int}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetIssue(int year, int month) =>
        new ResultActionResult<PublicMagazineIssueDto>(await magazine.GetPublicIssueAsync(year, month));

    // The cover, a page image, the PDF or an article's image. Only files of published content resolve here.
    [HttpGet("assets/{fileId:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Asset(Guid fileId)
    {
        var file = await magazine.OpenPublicAssetAsync(fileId);
        if (file is null) return NotFound();
        return File(file.Content, file.ContentType, file.FileName, enableRangeProcessing: true);
    }

    // /magazine/articles/{slug}
    [HttpGet("articles/{slug}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetArticle(string slug) =>
        new ResultActionResult<PublicMagazineArticleDto>(await magazine.GetPublicArticleAsync(slug));
}
