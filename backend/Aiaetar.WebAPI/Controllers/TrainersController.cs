using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.TrainerService;
using Aiaetar.Services.Services.TrainerService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The trainers page's copy, kept by the institute. content.manage covers the whole module: there is no separate read
// permission, because every field here is already public once the profile is published.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/trainers")]
public class TrainersController(ITrainerService trainerService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] TrainerQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<TrainerProfileDto>>(await trainerService.GetAllAsync(query));

    [HttpPost]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create([FromBody] SaveTrainerProfileDto dto) =>
        new ResultActionResult<TrainerProfileDto>(await trainerService.CreateAsync(User.GetUserId(), dto));

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(Guid id, [FromBody] SaveTrainerProfileDto dto) =>
        new ResultActionResult<TrainerProfileDto>(await trainerService.UpdateAsync(User.GetUserId(), id, dto));

    // Publishing is its own action: a profile that is edited is not published by the edit, and a draft is invisible
    // on the public page until someone says so.
    [HttpPut("{id:guid}/published")]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetPublished(Guid id, [FromBody] PublishTrainerProfileDto dto) =>
        new ResultActionResult<TrainerProfileDto>(await trainerService.SetPublishedAsync(User.GetUserId(), id, dto.IsPublished));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await trainerService.DeleteAsync(id));

    // Multipart: the photo alone, replaced as a whole.
    [HttpPost("{id:guid}/photo")]
    [RequestSizeLimit(UploadLimits.DocumentRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.DocumentRequestBytes)]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status413PayloadTooLarge)]
    public async Task<IActionResult> UploadPhoto(Guid id, IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<TrainerProfileDto>(
            await trainerService.UploadPhotoAsync(User.GetUserId(), id, content, file.FileName));
    }

    [HttpDelete("{id:guid}/photo")]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> RemovePhoto(Guid id) =>
        new ResultActionResult<TrainerProfileDto>(await trainerService.RemovePhotoAsync(User.GetUserId(), id));

    [HttpGet("{id:guid}/photo")]
    [Authorize(Policy = Permissions.ContentManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Photo(Guid id) =>
        new FileResultActionResult(await trainerService.OpenPhotoAsync(User.GetUserId(), id));
}
