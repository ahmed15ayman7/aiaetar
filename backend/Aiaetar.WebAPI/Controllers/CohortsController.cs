using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.ProgramService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/cohorts")]
public class CohortsController(ICohortService cohortService, IEnrollmentService enrollmentService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.PeopleView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] CohortQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<CohortProfileDto>>(await cohortService.GetAllAsync(query));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.PeopleView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<CohortDetailsDto>(await cohortService.GetDetailsAsync(id));

    [HttpPost]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    public async Task<IActionResult> Create([FromBody] CreateCohortDto dto) =>
        new ResultActionResult<CohortDetailsDto>(await cohortService.CreateAsync(dto));

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateCohortDto dto) =>
        new ResultActionResult<CohortDetailsDto>(await cohortService.UpdateAsync(id, dto));

    [HttpPost("{id:guid}/enrollments")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register(Guid id, [FromBody] CreateEnrollmentDto dto) =>
        new ResultActionResult<EnrollmentDetailsDto>(await enrollmentService.RegisterAsync(User.GetUserId(), id, dto));

    [HttpPut("{id:guid}/facility")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> LinkFacility(Guid id, [FromBody] LinkCohortFacilityDto dto) =>
        new ResultActionResult<CohortDetailsDto>(await cohortService.LinkFacilityAsync(User.GetUserId(), id, dto));

    // A facility pays once for the whole cohort. Needs a 2FA session and a fresh code (step-up).
    [HttpPost("{id:guid}/contract-payment/confirm")]
    [Authorize(Policy = Permissions.PaymentsConfirm)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ConfirmContractPayment(Guid id, [FromBody] ConfirmContractPaymentDto dto) =>
        new ResultActionResult<CohortDetailsDto>(await cohortService.ConfirmContractPaymentAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/contract-receipt/reject")]
    [Authorize(Policy = Permissions.PaymentsConfirm)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RejectContractReceipt(Guid id, [FromBody] RejectContractReceiptDto dto) =>
        new ResultActionResult<CohortDetailsDto>(await cohortService.RejectContractReceiptAsync(User.GetUserId(), id, dto));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await cohortService.DeleteAsync(id));
}
