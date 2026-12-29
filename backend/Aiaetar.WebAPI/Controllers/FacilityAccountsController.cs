using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.PortalService;
using Aiaetar.Services.Services.PortalService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The institute opens a facility's portal: its first general manager, its other accounts and its departments. Accounts
// always live in the live database, so this works on live facilities only.
[ApiController]
[ApiVersion("1.0")]
[LiveData]
[Authorize(Policy = Permissions.FacilitiesManage)]
[Route("api/v{version:apiVersion}/facilities/{facilityId:guid}")]
public class FacilityAccountsController(IFacilityAccountService accounts) : ControllerBase
{
    [HttpGet("accounts")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> List(Guid facilityId) =>
        new ResultActionResult<IReadOnlyList<FacilityAccountDto>>(await accounts.ListAsync(facilityId));

    [HttpPost("accounts")]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create(Guid facilityId, [FromBody] CreateFacilityAccountDto dto) =>
        new ResultActionResult<FacilityAccountDto>(await accounts.CreateAsync(facilityId, dto));

    [HttpPut("accounts/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(Guid facilityId, Guid id, [FromBody] UpdateFacilityAccountDto dto) =>
        new ResultActionResult<FacilityAccountDto>(await accounts.UpdateAsync(facilityId, id, dto));

    [HttpPost("accounts/{id:guid}/resend-invitation")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ResendInvitation(Guid facilityId, Guid id) =>
        new ResultActionResult(await accounts.ResendInvitationAsync(facilityId, id));

    [HttpGet("departments")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Departments(Guid facilityId) =>
        new ResultActionResult<IReadOnlyList<FacilityDepartmentDto>>(await accounts.ListDepartmentsAsync(facilityId));

    [HttpPost("departments")]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AddDepartment(Guid facilityId, [FromBody] SaveFacilityDepartmentDto dto) =>
        new ResultActionResult<FacilityDepartmentDto>(await accounts.AddDepartmentAsync(facilityId, dto));

    [HttpDelete("departments/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteDepartment(Guid facilityId, Guid id) =>
        new ResultActionResult(await accounts.DeleteDepartmentAsync(facilityId, id));
}
