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
[Route("api/v{version:apiVersion}/programs")]
public class ProgramsController(IProgramService programService) : ControllerBase
{
    // Scope matrix: "view people, programs and cohorts" is one permission.
    [HttpGet]
    [Authorize(Policy = Permissions.PeopleView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] ProgramQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<ProgramProfileDto>>(await programService.GetAllAsync(query));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.PeopleView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<ProgramDetailsDto>(await programService.GetDetailsAsync(id));

    [HttpPost]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create([FromBody] CreateProgramDto dto) =>
        new ResultActionResult<ProgramDetailsDto>(await programService.CreateAsync(dto));

    // A picture is uploaded first; the URL it returns is then saved as the programme's image. It goes public once a
    // published programme uses it.
    [HttpPost("images")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status413PayloadTooLarge)]
    [ProducesResponseType(StatusCodes.Status415UnsupportedMediaType)]
    public async Task<IActionResult> UploadImage(IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<ProgramImageDto>(await programService.UploadImageAsync(content, file.FileName, User.GetUserId()));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateProgramDto dto) =>
        new ResultActionResult<ProgramDetailsDto>(await programService.UpdateAsync(id, dto));

    [HttpPut("{id:guid}/modules")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ReplaceModules(Guid id, [FromBody] UpdateProgramModulesDto dto) =>
        new ResultActionResult<ProgramDetailsDto>(await programService.ReplaceModulesAsync(id, dto));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await programService.DeleteAsync(id));
}
