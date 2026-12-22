using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssessmentService;
using Aiaetar.Services.Services.AssessmentService.Dtos;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Facility assessments (form FAR): opened as a draft, answered item by item, then signed by the lead auditor, quality
// control and the executive director. The auditor never signs the two later steps.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/assessments")]
public class AssessmentsController(IAssessmentService assessmentService, IFileService fileService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.QualityView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] AssessmentQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<AssessmentProfileDto>>(await assessmentService.GetAllAsync(query));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.QualityView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<AssessmentDetailsDto>(await assessmentService.GetDetailsAsync(User.GetUserId(), id));

    // The report as a PDF; marked as a draft until the last signature.
    [HttpGet("{id:guid}/report")]
    [Authorize(Policy = Permissions.QualityView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetReport(Guid id) =>
        new FileResultActionResult(await assessmentService.GetReportAsync(User.GetUserId(), id));

    [HttpPost]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Create([FromBody] CreateAssessmentDto dto) =>
        new ResultActionResult<AssessmentDetailsDto>(await assessmentService.CreateAsync(User.GetUserId(), dto));

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateAssessmentDto dto) =>
        new ResultActionResult<AssessmentDetailsDto>(await assessmentService.UpdateAsync(User.GetUserId(), id, dto));

    // Only the items that changed: the form saves as the auditor works.
    [HttpPut("{id:guid}/items")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AnswerItems(Guid id, [FromBody] AnswerItemsDto dto) =>
        new ResultActionResult<AssessmentDetailsDto>(await assessmentService.AnswerItemsAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/submit")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Submit(Guid id) =>
        new ResultActionResult<AssessmentDetailsDto>(await assessmentService.SubmitAsync(User.GetUserId(), id));

    [HttpPost("{id:guid}/review")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Review(Guid id) =>
        new ResultActionResult<AssessmentDetailsDto>(await assessmentService.ReviewAsync(User.GetUserId(), id));

    [HttpPost("{id:guid}/approve")]
    [Authorize(Policy = Permissions.AssessmentsApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Approve(Guid id, [FromBody] ApproveAssessmentDto dto) =>
        new ResultActionResult<AssessmentDetailsDto>(await assessmentService.ApproveAsync(User.GetUserId(), id, dto));

    // Either signer can send it back to the auditor, with a reason.
    [HttpPost("{id:guid}/return")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Return(Guid id, [FromBody] ReturnAssessmentDto dto) =>
        new ResultActionResult<AssessmentDetailsDto>(await assessmentService.ReturnAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/follow-ups")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddFollowUp(Guid id, [FromBody] CreateFollowUpDto dto) =>
        new ResultActionResult<AssessmentDetailsDto>(await assessmentService.AddFollowUpAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/follow-ups/{followUpId:guid}/done")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CompleteFollowUp(Guid id, Guid followUpId) =>
        new ResultActionResult<AssessmentDetailsDto>(await assessmentService.CompleteFollowUpAsync(User.GetUserId(), id, followUpId));

    // Evidence for an item or for closing a finding.
    [HttpPost("files")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status415UnsupportedMediaType)]
    public async Task<IActionResult> UploadEvidence(IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<StoredFileDto>(await fileService.UploadAsync(FileBucket.Reports, content, file.FileName, User.GetUserId()));
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await assessmentService.DeleteAsync(id));
}
