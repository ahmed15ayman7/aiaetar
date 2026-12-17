using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.MagazineService;
using Aiaetar.Services.Services.MagazineService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The public side of submissions and the newsletter: no account, a rate limit on the form, and a private link the
// writer keeps. Reading and downloading the magazine stay free for everyone.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/magazine")]
[AllowAnonymous]
[NoIndex]
public class PublicMagazineSubmissionsController(
    IMagazineSubmissionService submissions,
    IFileService fileService) : ControllerBase
{
    // The Word or PDF itself, up to 10 MB, before the form is sent.
    [HttpPost("submissions/files")]
    [RequestSizeLimit(UploadLimits.DocumentRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.DocumentRequestBytes)]
    [EnableRateLimiting(RateLimitingExtension.VerifyPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Upload(IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<StoredFileDto>(await fileService.UploadDocumentAsync(content, file.FileName, Guid.Empty));
    }

    [HttpPost("submissions")]
    [EnableRateLimiting(RateLimitingExtension.VerifyPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Submit([FromBody] SubmitMagazineArticleDto dto) =>
        new ResultActionResult<SubmitMagazineArticleResultDto>(await submissions.SubmitAsync(dto));

    // The writer's private link: the stage, the trail and their own files.
    [HttpGet("submissions/{token}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetByToken(string token) =>
        new ResultActionResult<PublicMagazineSubmissionDto>(await submissions.GetByTokenAsync(token));

    // A new version of the same piece, from the same link; earlier versions stay.
    [HttpPost("submissions/{token}/revisions")]
    [EnableRateLimiting(RateLimitingExtension.VerifyPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AddRevision(string token, [FromBody] AddSubmissionRevisionDto dto) =>
        new ResultActionResult<PublicMagazineSubmissionDto>(await submissions.AddRevisionAsync(token, dto));

    // Double opt-in: this only records the request; nothing is sent to the address until the link is opened.
    [HttpPost("subscriptions")]
    [EnableRateLimiting(RateLimitingExtension.VerifyPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Subscribe([FromBody] SubscribeDto dto) =>
        new ResultActionResult(await submissions.SubscribeAsync(dto));

    [HttpGet("subscriptions/confirm/{token}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ConfirmSubscription(string token) =>
        new ResultActionResult(await submissions.ConfirmSubscriptionAsync(token));

    [HttpGet("subscriptions/unsubscribe/{token}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Unsubscribe(string token) =>
        new ResultActionResult(await submissions.UnsubscribeAsync(token));

    // The counters the reader reports: a view, a download or a print, per issue or per article, per day.
    [HttpPost("metrics")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RecordMetric([FromBody] RecordMagazineMetricDto dto)
    {
        await submissions.RecordMetricAsync(dto);
        return NoContent();
    }
}
