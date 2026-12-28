using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FacilityService;
using Aiaetar.Services.Services.FacilityService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/facilities")]
public class FacilitiesController(IFacilityService facilityService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.FacilitiesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] FacilityQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<FacilityProfileDto>>(await facilityService.GetAllAsync(query));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.FacilitiesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<FacilityDetailsDto>(await facilityService.GetDetailsAsync(id));

    [HttpPost]
    [Authorize(Policy = Permissions.FacilitiesManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create([FromBody] CreateFacilityDto dto) =>
        new ResultActionResult<FacilityDetailsDto>(await facilityService.CreateAsync(User.GetUserId(), dto));

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.FacilitiesManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateFacilityDto dto) =>
        new ResultActionResult<FacilityDetailsDto>(await facilityService.UpdateAsync(User.GetUserId(), id, dto));

    [HttpGet("/api/v{version:apiVersion}/holdings")]
    [Authorize(Policy = Permissions.FacilitiesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Holdings() =>
        new ResultActionResult<IReadOnlyList<HoldingDto>>(await facilityService.ListHoldingsAsync());

    [HttpPost("/api/v{version:apiVersion}/holdings")]
    [Authorize(Policy = Permissions.FacilitiesManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateHolding([FromBody] CreateHoldingDto dto) =>
        new ResultActionResult<HoldingDto>(await facilityService.CreateHoldingAsync(dto));

    // Retire, never delete: issued certificates keep pointing at the facility.
    [HttpPost("{id:guid}/deactivate")]
    [Authorize(Policy = Permissions.FacilitiesManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Deactivate(Guid id) =>
        new ResultActionResult<FacilityDetailsDto>(await facilityService.DeactivateAsync(User.GetUserId(), id));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.FacilitiesManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await facilityService.DeleteAsync(id));
}
