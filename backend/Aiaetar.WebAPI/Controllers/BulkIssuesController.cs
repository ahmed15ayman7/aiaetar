using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.Services.Services.BulkIssueService.Dtos;
using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Bulk issue from Excel: download the template, upload it for a row-by-row preview, confirm, then follow progress.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/certificates/bulk-issues")]
[Authorize(Policy = Permissions.CertificatesDraft)]
public class BulkIssuesController(IBulkIssueService bulkIssueService, IBatchMinutesPdfService minutes) : ControllerBase
{
    [HttpGet("template")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult GetTemplate() => new FileResultActionResult(bulkIssueService.GetTemplate());

    // Multipart: cohortId, templateCode, Fields[key]=value, and the .xlsx as "file" (up to 2 MB, 500 rows).
    // Nothing is issued yet: the answer is the preview.
    [HttpPost]
    [RequestSizeLimit(UploadLimits.BulkIssueRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.BulkIssueRequestBytes)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status415UnsupportedMediaType)]
    public async Task<IActionResult> Preview([FromForm] CreateBulkIssueDto dto, IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<BulkIssueJobDetailsDto>(await bulkIssueService.PreviewAsync(User.GetUserId(), dto, content, file.FileName));
    }

    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] int pageIndex = 1, [FromQuery] int pageSize = 25) =>
        new ResultActionResult<PaginatedResultDto<BulkIssueJobProfileDto>>(
            await bulkIssueService.GetAllAsync(Math.Max(1, pageIndex), Math.Clamp(pageSize, 1, 100)));

    // Progress and every row's outcome; poll it while the upload runs.
    [HttpGet("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<BulkIssueJobDetailsDto>(await bulkIssueService.GetDetailsAsync(id));

    [HttpPost("{id:guid}/confirm")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Confirm(Guid id, ConfirmBulkIssueDto dto) =>
        new ResultActionResult<BulkIssueJobDetailsDto>(await bulkIssueService.ConfirmAsync(User.GetUserId(), id, dto));

    // CERT-F04: the printed approval minutes of a finished batch, with each issued certificate's serial.
    [HttpGet("{id:guid}/minutes")]
    [Authorize(Policy = Permissions.CertificatesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> GetMinutes(Guid id) =>
        new FileResultActionResult(await minutes.GetMinutesAsync(id));

    [HttpGet("{id:guid}/errors")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetErrorReport(Guid id) =>
        new FileResultActionResult(await bulkIssueService.GetErrorReportAsync(id));
}
