using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.ProgramService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Public on purpose: the website's program pages. Published programs and open cohorts only; no prices beyond the
// list fee, no counts beyond seats left. Under the general rate limit.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/programs")]
[AllowAnonymous]
public class PublicProgramsController(IProgramService programService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll() =>
        new ResultActionResult<IReadOnlyList<PublicProgramDto>>(await programService.GetPublishedAsync());

    [HttpGet("{code}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetByCode(string code) =>
        new ResultActionResult<PublicProgramDto>(await programService.GetPublishedByCodeAsync(code));

    [HttpGet("images/{fileId:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Image(Guid fileId)
    {
        var file = await programService.OpenPublicImageAsync(fileId);
        if (file is null) return NotFound();
        return File(file.Content, file.ContentType, file.FileName);
    }
}
