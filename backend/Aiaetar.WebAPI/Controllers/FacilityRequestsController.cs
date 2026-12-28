using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.PortalService;
using Aiaetar.Services.Services.PortalService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// What facilities asked for from their portals, and the institute's answers.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/facility-requests")]
public class FacilityRequestsController(IFacilityRequestService requests) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.FacilitiesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] FacilityRequestQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<FacilityRequestDto>>(await requests.GetAllAsync(query));

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.FacilitiesManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Answer(Guid id, [FromBody] AnswerFacilityRequestDto dto) =>
        new ResultActionResult<FacilityRequestDto>(await requests.AnswerAsync(User.GetUserId(), id, dto));
}
