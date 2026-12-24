using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Services.TeamService;
using Aiaetar.Services.Services.TeamService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Public on purpose: the about page's leadership block. Published entries only, in the institute's order, and a photo
// only where there is one.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/team")]
[AllowAnonymous]
public class PublicTeamController(ITeamService teamService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll() =>
        new ResultActionResult<IReadOnlyList<PublicTeamMemberDto>>(await teamService.GetPublishedAsync());

    [HttpGet("{id:guid}/photo")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Photo(Guid id)
    {
        var file = await teamService.OpenPublicPhotoAsync(id);
        if (file is null) return NotFound();
        return File(file.Content, file.ContentType, file.FileName);
    }
}
