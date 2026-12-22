using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.AssessmentService;
using Aiaetar.Services.Services.AssessmentService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The readiness measurement of an assessment (form MQ): opened once, answered question by question as the parties send
// their evidence, closed by quality control, and opened again for the next round.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/assessments/{assessmentId:guid}/measurement")]
public class MeasurementsController(IMeasurementService measurementService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.QualityView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(Guid assessmentId) =>
        new ResultActionResult<MeasurementDto>(await measurementService.GetAsync(assessmentId));

    // The form as a PDF, marked as a draft until it is closed; with a party, that party's questions to hand over.
    [HttpGet("report")]
    [Authorize(Policy = Permissions.QualityView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetReport(Guid assessmentId, [FromQuery] string? party) =>
        new FileResultActionResult(await measurementService.GetReportAsync(assessmentId, party));

    [HttpPost]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Open(Guid assessmentId) =>
        new ResultActionResult<MeasurementDto>(await measurementService.OpenAsync(User.GetUserId(), assessmentId));

    // Only the questions that changed: the form saves as people work.
    [HttpPut("answers")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Answer(Guid assessmentId, [FromBody] AnswerQuestionsDto dto) =>
        new ResultActionResult<MeasurementDto>(await measurementService.AnswerAsync(assessmentId, dto));

    [HttpPost("close")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Close(Guid assessmentId) =>
        new ResultActionResult<MeasurementDto>(await measurementService.CloseAsync(User.GetUserId(), assessmentId));

    [HttpPost("reopen")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Reopen(Guid assessmentId) =>
        new ResultActionResult<MeasurementDto>(await measurementService.ReopenAsync(User.GetUserId(), assessmentId));

    [HttpPut("signed-copies")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AddSignedCopy(Guid assessmentId, [FromBody] SignedCopyDto dto) =>
        new ResultActionResult<MeasurementDto>(await measurementService.AddSignedCopyAsync(assessmentId, dto));
}
