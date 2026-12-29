using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.AssistantService.Dtos;
using Aiaetar.Services.Services.ManualService;
using Aiaetar.Services.Services.ManualService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// A facility's operating manual and the assistant that answers from it. Staff only; the PDF itself opens through /files.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/facilities/{facilityId:guid}/manual")]
[Authorize(Policy = Permissions.FacilitiesView)]
public class FacilityManualsController(IManualService manualService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(Guid facilityId) =>
        new ResultActionResult<FacilityManualsDto>(await manualService.GetAsync(facilityId));

    [HttpPost]
    [RequestSizeLimit(UploadLimits.ManualRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.ManualRequestBytes)]
    [Authorize(Policy = Permissions.FacilitiesManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status413PayloadTooLarge)]
    [ProducesResponseType(StatusCodes.Status415UnsupportedMediaType)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Upload(Guid facilityId, IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<FacilityManualsDto>(await manualService.UploadAsync(User.GetUserId(), facilityId, content, file.FileName));
    }

    [HttpGet("pages/{number:int}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Page(Guid facilityId, int number) =>
        new ResultActionResult<ManualPageDto>(await manualService.GetPageAsync(facilityId, number));

    // Rate limited per session, like the dashboard's assistant: every message is a paid model call.
    [HttpPost("chat")]
    [EnableRateLimiting(RateLimitingExtension.StaffAssistantPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Chat(Guid facilityId, [FromBody] ChatRequestDto dto, CancellationToken cancellationToken) =>
        new ResultActionResult<ManualReplyDto>(await manualService.AskAsync(facilityId, dto, byFacility: false, cancellationToken));
}
