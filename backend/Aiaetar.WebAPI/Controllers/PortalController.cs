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

// A facility's own portal: where it stands, its people, its requests. The facility always comes from the signed-in
// account (PortalMember), so no route or body here names one.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/portal")]
public class PortalController(IPortalOverviewService overview, IFacilityAccountService accounts, IFacilityRequestService requests) : ControllerBase
{
    [HttpGet("home")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Home)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Home() =>
        new ResultActionResult<PortalHomeDto>(await overview.GetHomeAsync(HttpContext.PortalMember()));

    [HttpGet("readiness")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Readiness)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Readiness() =>
        new ResultActionResult<PortalReadinessDto>(await overview.GetReadinessAsync(HttpContext.PortalMember()));

    [HttpGet("facility")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Facility)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Facility() =>
        new ResultActionResult<PortalFacilityDto>(await overview.GetFacilityAsync(HttpContext.PortalMember()));

    [HttpPut("facility/contacts")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Facility)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdateContacts([FromBody] UpdatePortalContactsDto dto) =>
        new ResultActionResult<PortalFacilityDto>(await overview.UpdateContactsAsync(HttpContext.PortalMember(), dto));

    [HttpGet("activity")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Activity)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Activity([FromQuery] int pageIndex = 1, [FromQuery] int pageSize = 25) =>
        new ResultActionResult<PaginatedResultDto<PortalActivityDto>>(await overview.GetActivityAsync(HttpContext.PortalMember(), pageIndex, pageSize));

    [HttpGet("requests")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Requests)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Requests([FromQuery] int pageIndex = 1, [FromQuery] int pageSize = 25) =>
        new ResultActionResult<PaginatedResultDto<FacilityRequestDto>>(await requests.ListMineAsync(HttpContext.PortalMember(), pageIndex, pageSize));

    [HttpPost("requests")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Requests)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> SendRequest([FromBody] CreateFacilityRequestDto dto) =>
        new ResultActionResult<FacilityRequestDto>(await requests.CreateAsync(HttpContext.PortalMember(), dto));

    [HttpGet("departments")]
    [Authorize(Policy = PortalPolicies.Any)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Departments() =>
        new ResultActionResult<IReadOnlyList<FacilityDepartmentDto>>(await accounts.ListDepartmentsAsync(HttpContext.PortalMember().FacilityId));

    [HttpPost("departments")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Facility)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> AddDepartment([FromBody] SaveFacilityDepartmentDto dto) =>
        new ResultActionResult<FacilityDepartmentDto>(await accounts.AddDepartmentAsync(HttpContext.PortalMember().FacilityId, dto, HttpContext.PortalMember()));

    [HttpDelete("departments/{id:guid}")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Facility)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> DeleteDepartment(Guid id) =>
        new ResultActionResult(await accounts.DeleteDepartmentAsync(HttpContext.PortalMember().FacilityId, id, HttpContext.PortalMember()));

    [HttpGet("users")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Users)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetUsers() =>
        new ResultActionResult<IReadOnlyList<FacilityAccountDto>>(await accounts.ListAsync(HttpContext.PortalMember().FacilityId));

    [HttpPost("users")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Users)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> AddUser([FromBody] CreateFacilityAccountDto dto) =>
        new ResultActionResult<FacilityAccountDto>(await accounts.CreateAsync(HttpContext.PortalMember().FacilityId, dto, HttpContext.PortalMember()));

    [HttpPut("users/{id:guid}")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Users)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdateUser(Guid id, [FromBody] UpdateFacilityAccountDto dto) =>
        new ResultActionResult<FacilityAccountDto>(await accounts.UpdateAsync(HttpContext.PortalMember().FacilityId, id, dto, HttpContext.PortalMember()));

    [HttpPost("users/{id:guid}/resend-invitation")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Users)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ResendInvitation(Guid id) =>
        new ResultActionResult(await accounts.ResendInvitationAsync(HttpContext.PortalMember().FacilityId, id));

    // Which sections each role opens in this facility; one person can be given their own (below).
    [HttpGet("access")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Users)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Access() =>
        new ResultActionResult<PortalAccessDto>(await accounts.GetAccessAsync(HttpContext.PortalMember().FacilityId));

    [HttpPut("access")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Users)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> SaveAccess([FromBody] PortalAccessDto dto) =>
        new ResultActionResult<PortalAccessDto>(await accounts.SaveAccessAsync(HttpContext.PortalMember(), dto));

    [HttpPut("users/{id:guid}/access")]
    [Authorize(Policy = PortalPolicies.Section + PortalSections.Users)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> SaveUserAccess(Guid id, [FromBody] SaveUserAccessDto dto) =>
        new ResultActionResult<FacilityAccountDto>(await accounts.SaveUserAccessAsync(HttpContext.PortalMember(), id, dto));
}
