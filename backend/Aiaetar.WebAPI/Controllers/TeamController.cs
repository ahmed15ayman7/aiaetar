using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.TeamService;
using Aiaetar.Services.Services.TeamService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The about page's leadership block, kept by the institute. content.manage covers the whole module: every field here is
// public once the entry is published.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/team")]
public class TeamController(ITeamService teamService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] TeamQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<TeamMemberDto>>(await teamService.GetAllAsync(query));

    [HttpPost]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create([FromBody] SaveTeamMemberDto dto) =>
        new ResultActionResult<TeamMemberDto>(await teamService.CreateAsync(User.GetUserId(), dto));

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(Guid id, [FromBody] SaveTeamMemberDto dto) =>
        new ResultActionResult<TeamMemberDto>(await teamService.UpdateAsync(User.GetUserId(), id, dto));

    [HttpPut("{id:guid}/published")]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetPublished(Guid id, [FromBody] PublishTeamMemberDto dto) =>
        new ResultActionResult<TeamMemberDto>(await teamService.SetPublishedAsync(User.GetUserId(), id, dto.IsPublished));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await teamService.DeleteAsync(id));

    // Multipart: the photo alone. A block where not everyone has one, so removing it is a normal action too.
    [HttpPost("{id:guid}/photo")]
    [RequestSizeLimit(UploadLimits.DocumentRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.DocumentRequestBytes)]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status413PayloadTooLarge)]
    public async Task<IActionResult> UploadPhoto(Guid id, IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<TeamMemberDto>(
            await teamService.UploadPhotoAsync(User.GetUserId(), id, content, file.FileName));
    }

    [HttpDelete("{id:guid}/photo")]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> RemovePhoto(Guid id) =>
        new ResultActionResult<TeamMemberDto>(await teamService.RemovePhotoAsync(User.GetUserId(), id));

    [HttpGet("{id:guid}/photo")]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Photo(Guid id) =>
        new FileResultActionResult(await teamService.OpenPhotoAsync(User.GetUserId(), id));
}
