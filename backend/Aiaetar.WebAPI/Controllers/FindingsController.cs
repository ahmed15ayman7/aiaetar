using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssessmentService;
using Aiaetar.Services.Services.AssessmentService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Nonconformities, observations and improvement opportunities against facilities. A finding closes on evidence that
// someone else verified.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/findings")]
public class FindingsController(IFindingService findingService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.QualityView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] FindingQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<FindingDto>>(await findingService.GetAllAsync(User.GetUserId(), query));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.QualityView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<FindingDto>(await findingService.GetDetailsAsync(User.GetUserId(), id));

    [HttpPost]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Create([FromBody] CreateFindingDto dto) =>
        new ResultActionResult<FindingDto>(await findingService.CreateAsync(User.GetUserId(), dto));

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateFindingDto dto) =>
        new ResultActionResult<FindingDto>(await findingService.UpdateAsync(User.GetUserId(), id, dto));

    // The responsible party's fix and its proof.
    [HttpPost("{id:guid}/resolve")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Resolve(Guid id, [FromBody] ResolveFindingDto dto) =>
        new ResultActionResult<FindingDto>(await findingService.ResolveAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/verify")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Verify(Guid id, [FromBody] VerifyFindingDto dto) =>
        new ResultActionResult<FindingDto>(await findingService.VerifyAsync(User.GetUserId(), id, dto));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await findingService.DeleteAsync(id));
}
