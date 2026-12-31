using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Services.CertificateService.Dtos;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.GroupIssueService;
using Aiaetar.Services.Services.GroupIssueService.Dtos;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/certificates")]
public class CertificatesController(ICertificateService certificateService, IGroupIssueService groupIssueService, ICertificatePdfService pdfService, IFileService fileService) : ControllerBase
{
    [HttpGet("templates")]
    [Authorize(Policy = Permissions.CertificatesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTemplates() =>
        new ResultActionResult<IReadOnlyList<CertificateTemplateDto>>(await certificateService.GetTemplatesAsync());

    [HttpGet]
    [Authorize(Policy = Permissions.CertificatesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] CertificateQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<CertificateProfileDto>>(await certificateService.GetAllAsync(query));

    // The home dashboard: counts per state, monthly issuing (this year and last) and this month's public checks.
    [HttpGet("stats")]
    [Authorize(Policy = Permissions.CertificatesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetStats() =>
        new ResultActionResult<CertificateStatsDto>(await certificateService.GetStatsAsync());

    // "مستني اعتمادك": oldest submission first.
    // The register as Excel, with the filters on screen. A POST because it carries a 2FA code.
    [HttpPost("export")]
    [Authorize(Policy = Permissions.ReportsExport)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Export([FromBody] ExportCertificatesDto dto) =>
        new FileResultActionResult(await certificateService.ExportAsync(User.GetUserId(), dto));

    [HttpGet("approvals")]
    [Authorize(Policy = Permissions.CertificatesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetApprovalQueue([FromQuery] int pageIndex = 1, [FromQuery] int pageSize = 25) =>
        new ResultActionResult<PaginatedResultDto<CertificateProfileDto>>(
            await certificateService.GetApprovalQueueAsync(Math.Max(1, pageIndex), Math.Clamp(pageSize, 1, 100)));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.CertificatesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<CertificateDetailsDto>(await certificateService.GetDetailsAsync(id));

    [HttpPost]
    [Authorize(Policy = Permissions.CertificatesDraft)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateDraft([FromBody] CreateCertificateDraftDto dto) =>
        new ResultActionResult<CertificateDetailsDto>(await certificateService.CreateDraftAsync(User.GetUserId(), dto));

    // One certificate each for several people; a typed course that matches no program becomes a draft program.
    [HttpPost("group")]
    [Authorize(Policy = Permissions.CertificatesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> IssueGroup([FromBody] GroupIssueDto dto) =>
        new ResultActionResult<GroupIssueResultDto>(await groupIssueService.IssueAsync(User.GetUserId(), dto));

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.CertificatesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateDraft(Guid id, [FromBody] UpdateCertificateDraftDto dto) =>
        new ResultActionResult<CertificateDetailsDto>(await certificateService.UpdateDraftAsync(User.GetUserId(), id, dto));

    // The certificate designed outside the system, in one language or both, put on a draft once its QR is in it.
    [HttpPut("{id:guid}/files")]
    [Authorize(Policy = Permissions.CertificatesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> SetFiles(Guid id, [FromBody] CertificateFilesDto dto) =>
        new ResultActionResult<CertificateDetailsDto>(await certificateService.SetFilesAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/submit")]
    [Authorize(Policy = Permissions.CertificatesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Submit(Guid id) =>
        new ResultActionResult<CertificateDetailsDto>(await certificateService.SubmitAsync(User.GetUserId(), id));

    [HttpPost("{id:guid}/approve")]
    [Authorize(Policy = Permissions.CertificatesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Approve(Guid id, [FromBody] ApproveCertificateDto dto) =>
        new ResultActionResult<CertificateDetailsDto>(await certificateService.ApproveAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/return")]
    [Authorize(Policy = Permissions.CertificatesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Return(Guid id, [FromBody] ReturnCertificateDto dto) =>
        new ResultActionResult<CertificateDetailsDto>(await certificateService.ReturnAsync(User.GetUserId(), id, dto));

    [HttpPost("bulk-approve/preview")]
    [Authorize(Policy = Permissions.CertificatesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> PreviewBulkApprove([FromBody] BulkApprovePreviewDto dto) =>
        new ResultActionResult<BulkApproveResultDto>(await certificateService.PreviewBulkApproveAsync(User.GetUserId(), dto));

    [HttpPost("bulk-approve")]
    [Authorize(Policy = Permissions.CertificatesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> BulkApprove([FromBody] BulkApproveDto dto) =>
        new ResultActionResult<BulkApproveResultDto>(await certificateService.BulkApproveAsync(User.GetUserId(), dto));

    // CERT-F06: same serial and QR, a new version that goes to approval.
    [HttpPost("{id:guid}/corrections")]
    [Authorize(Policy = Permissions.CertificatesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RequestCorrection(Guid id, [FromBody] CorrectionDto dto) =>
        new ResultActionResult<CertificateDetailsDto>(await certificateService.RequestCorrectionAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/suspend")]
    [Authorize(Policy = Permissions.CertificatesRevoke)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Suspend(Guid id, [FromBody] SuspendCertificateDto dto) =>
        new ResultActionResult<CertificateDetailsDto>(await certificateService.SuspendAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/reinstate")]
    [Authorize(Policy = Permissions.CertificatesRevoke)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Reinstate(Guid id, [FromBody] ReinstateCertificateDto dto) =>
        new ResultActionResult<CertificateDetailsDto>(await certificateService.ReinstateAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/revoke")]
    [Authorize(Policy = Permissions.CertificatesRevoke)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Revoke(Guid id, [FromBody] RevokeCertificateDto dto) =>
        new ResultActionResult<CertificateDetailsDto>(await certificateService.RevokeAsync(User.GetUserId(), id, dto));

    // The signed PDF of an approved version (the current one by default). 409 while it's still being made.
    // lang=en is the English copy of a certificate uploaded in both languages.
    [HttpGet("{id:guid}/pdf")]
    [Authorize(Policy = Permissions.CertificatesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> GetPdf(Guid id, [FromQuery] int? version, [FromQuery] string? lang) =>
        new FileResultActionResult(await pdfService.GetPdfAsync(id, version, english: lang == "en"), inline: true);

    // The certificate's QR on its own: the same design QR the PDF draws, as SVG or PNG, named by serial (by code on a draft).
    [HttpGet("{id:guid}/qr")]
    [Authorize(Policy = Permissions.CertificatesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> GetQr(Guid id, [FromQuery] string format = "svg") =>
        new FileResultActionResult(await pdfService.GetQrAsync(id, format));

    [HttpPost("{id:guid}/pdf/retry")]
    [Authorize(Policy = Permissions.CertificatesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RetryPdf(Guid id, [FromQuery] int? version) =>
        new ResultActionResult(await pdfService.RetryAsync(User.GetUserId(), id, version));

    // A correction's supporting document (CERT-F06) or a ready certificate: JPEG, PNG or PDF up to 10 MB. Its id is
    // then sent with the correction or the draft.
    [HttpPost("files")]
    [Authorize(Policy = Permissions.CertificatesDraft)]
    [RequestSizeLimit(UploadLimits.DocumentRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.DocumentRequestBytes)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status415UnsupportedMediaType)]
    public async Task<IActionResult> UploadDocument(IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<StoredFileDto>(await fileService.UploadDocumentAsync(content, file.FileName, User.GetUserId()));
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.CertificatesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id, [FromServices] IAuthorizationService authorization) =>
        new ResultActionResult(await certificateService.DeleteAsync(id,
            (await authorization.AuthorizeAsync(User, Permissions.CertificatesRevoke)).Succeeded));
}
