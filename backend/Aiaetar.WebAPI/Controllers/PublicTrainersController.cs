using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Services.TrainerService;
using Aiaetar.Services.Services.TrainerService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Public on purpose: the website's trainers page. Published profiles only, in the institute's order, and nothing but
// the copy the institute published about them.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/trainers")]
[AllowAnonymous]
public class PublicTrainersController(ITrainerService trainerService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll() =>
        new ResultActionResult<IReadOnlyList<PublicTrainerDto>>(await trainerService.GetPublishedAsync());

    [HttpGet("{id:guid}/photo")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Photo(Guid id)
    {
        var file = await trainerService.OpenPublicPhotoAsync(id);
        if (file is null) return NotFound();
        return File(file.Content, file.ContentType, file.FileName);
    }
}
