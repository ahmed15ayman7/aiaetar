using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.MagazineService;
using Aiaetar.Services.Services.MagazineService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The editorial side of submissions: the queue, one submission with its trail, the decision, and scheduling it into
// an issue. The public form and the writer's private link live on the public controller.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/magazine/submissions")]
public class MagazineSubmissionsController(IMagazineSubmissionService submissions) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] MagazineSubmissionQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<MagazineSubmissionProfileDto>>(await submissions.GetSubmissionsAsync(query));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(Guid id) =>
        new ResultActionResult<MagazineSubmissionDetailsDto>(await submissions.GetSubmissionAsync(id));

    [HttpPost("{id:guid}/decide")]
    [Authorize(Policy = Permissions.MagazineEdit)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Decide(Guid id, [FromBody] DecideSubmissionDto dto) =>
        new ResultActionResult<MagazineSubmissionDetailsDto>(await submissions.DecideAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/schedule")]
    [Authorize(Policy = Permissions.MagazinePublish)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Schedule(Guid id, [FromBody] ScheduleSubmissionDto dto) =>
        new ResultActionResult<MagazineSubmissionDetailsDto>(await submissions.ScheduleAsync(User.GetUserId(), id, dto));
}
