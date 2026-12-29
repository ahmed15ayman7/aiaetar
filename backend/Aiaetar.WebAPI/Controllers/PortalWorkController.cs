using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssistantService.Dtos;
using Aiaetar.Services.Services.ManualService;
using Aiaetar.Services.Services.ManualService.Dtos;
using Aiaetar.Services.Services.PortalService;
using Aiaetar.Services.Services.PortalService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The day-to-day half of the portal: findings, badges, documents, the manual and its assistant, training and payments.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/portal")]
public class PortalWorkController(IPortalFindingService findings, IPortalWorkService work, IManualService manuals) : ControllerBase
{
    [HttpGet("findings")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Findings)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Findings() =>
        new ResultActionResult<IReadOnlyList<PortalFindingDto>>(await findings.ListAsync(HttpContext.PortalMember()));

    [HttpPut("findings/{id:guid}/department")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Findings)]
    [Authorize(Policy = PortalPolicies.Managers)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> AssignFinding(Guid id, [FromBody] AssignFindingDto dto) =>
        new ResultActionResult<PortalFindingDto>(await findings.AssignAsync(HttpContext.PortalMember(), id, dto));

    [HttpPost("findings/{id:guid}/resolve")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Findings)]
    [RequestSizeLimit(UploadLimits.DocumentRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.DocumentRequestBytes)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ResolveFinding(Guid id, [FromForm] PortalResolveFindingDto dto, IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<PortalFindingDto>(await findings.ResolveAsync(HttpContext.PortalMember(), id, dto, content, file.FileName));
    }

    [HttpGet("findings/{id:guid}/file")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Findings)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> FindingFile(Guid id) =>
        new FileResultActionResult(await findings.OpenFileAsync(HttpContext.PortalMember(), id));

    [HttpGet("badges")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Badges)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Badges() =>
        new ResultActionResult<PortalBadgesDto>(await work.GetBadgesAsync(HttpContext.PortalMember()));

    [HttpPost("badges/{id:guid}/conditions/{position:int}")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Badges)]
    [RequestSizeLimit(UploadLimits.DocumentRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.DocumentRequestBytes)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> SendCondition(Guid id, int position, IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<PortalBadgesDto>(await work.SendConditionAsync(HttpContext.PortalMember(), id, position, content, file.FileName));
    }

    [HttpGet("certificates/{id:guid}/file")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Badges)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CertificateFile(Guid id) =>
        new FileResultActionResult(await work.OpenCertificateAsync(HttpContext.PortalMember(), id));

    [HttpGet("documents")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Guides)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Documents() =>
        new ResultActionResult<IReadOnlyList<PortalDocumentDto>>(await work.GetDocumentsAsync(HttpContext.PortalMember()));

    [HttpGet("documents/{id:guid}/file")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Guides)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> DocumentFile(Guid id) =>
        new FileResultActionResult(await work.OpenDocumentAsync(HttpContext.PortalMember(), id));

    [HttpGet("manual")]
    [Authorize(Policy = PortalPolicies.Manual)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Manual() =>
        new ResultActionResult<FacilityManualsDto>(await manuals.GetAsync(HttpContext.PortalMember().FacilityId));

    [HttpGet("manual/file")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Guides)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ManualFile() =>
        new FileResultActionResult(await work.OpenManualAsync(HttpContext.PortalMember()));

    [HttpGet("manual/pages/{number:int}")]
    [Authorize(Policy = PortalPolicies.Manual)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ManualPage(int number) =>
        new ResultActionResult<ManualPageDto>(await manuals.GetPageAsync(HttpContext.PortalMember().FacilityId, number));

    [HttpPost("manual/chat")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Assistant)]
    // Rate limited per session, like the staff assistants: every message is a paid model call.
    [EnableRateLimiting(RateLimitingExtension.StaffAssistantPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Ask([FromBody] ChatRequestDto dto, CancellationToken cancellationToken) =>
        new ResultActionResult<ManualReplyDto>(await manuals.AskAsync(HttpContext.PortalMember().FacilityId, dto, byFacility: true, cancellationToken));

    [HttpGet("manual/unanswered")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Requests)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Unanswered() =>
        new ResultActionResult<IReadOnlyList<PortalUnansweredDto>>(await work.GetUnansweredAsync(HttpContext.PortalMember()));

    [HttpGet("training")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Training)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Training() =>
        new ResultActionResult<PortalTrainingDto>(await work.GetTrainingAsync(HttpContext.PortalMember()));

    [HttpPut("training/{enrollmentId:guid}/department")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Training)]
    [Authorize(Policy = PortalPolicies.Managers)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> SetTraineeDepartment(Guid enrollmentId, [FromBody] SetTraineeDepartmentDto dto) =>
        new ResultActionResult<PortalTrainingDto>(await work.SetTraineeDepartmentAsync(HttpContext.PortalMember(), enrollmentId, dto));

    [HttpGet("payments")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Payments)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Payments() =>
        new ResultActionResult<PortalPaymentsDto>(await work.GetPaymentsAsync(HttpContext.PortalMember()));

    [HttpPost("payments/{cohortId:guid}/receipt")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Payments)]
    [RequestSizeLimit(UploadLimits.DocumentRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.DocumentRequestBytes)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> SendReceipt(Guid cohortId, [FromForm] SendContractReceiptDto dto, IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<PortalPaymentsDto>(await work.SendReceiptAsync(HttpContext.PortalMember(), cohortId, dto, content, file.FileName));
    }

    [HttpGet("payments/{cohortId:guid}/file")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Payments)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ReceiptFile(Guid cohortId) =>
        new FileResultActionResult(await work.OpenReceiptAsync(HttpContext.PortalMember(), cohortId));
}
