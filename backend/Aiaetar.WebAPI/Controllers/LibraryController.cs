using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.LibraryService;
using Aiaetar.Services.Services.LibraryService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The library: the institute's own guides, policies, forms and reports. Reading is quality.view; adding one is
// quality.manage, because a policy in the library is a statement the institute stands behind.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/library")]
public class LibraryController(ILibraryService libraryService, IFileService fileService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.QualityView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] LibraryQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<LibraryItemDto>>(await libraryService.GetAllAsync(query));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.QualityView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(Guid id) =>
        new ResultActionResult<LibraryItemDto>(await libraryService.GetAsync(id));

    // The document itself, for the reader. Served through the file store, so the bucket's read rule applies.
    [HttpGet("{id:guid}/file")]
    [Authorize(Policy = Permissions.QualityView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Download(Guid id)
    {
        var item = await libraryService.GetAsync(id);
        return item.Success && item.Data is not null
            ? new FileResultActionResult(await fileService.OpenAsync(User.GetUserId(), item.Data.FileId))
            : new ResultActionResult<LibraryItemDto>(item);
    }

    // Multipart: the document plus what the grid shows about it.
    [HttpPost]
    [RequestSizeLimit(UploadLimits.DocumentRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.DocumentRequestBytes)]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status413PayloadTooLarge)]
    public async Task<IActionResult> Add(
        IFormFile file, [FromForm] string title, [FromForm] LibraryKind kind,
        [FromForm] string? titleAr, [FromForm] string? summary, [FromForm] int? pageCount)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<LibraryItemDto>(
            await libraryService.AddAsync(User.GetUserId(), title, titleAr, kind, summary, pageCount, content, file.FileName));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateLibraryItemDto dto) =>
        new ResultActionResult<LibraryItemDto>(await libraryService.UpdateAsync(User.GetUserId(), id, dto));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.QualityManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await libraryService.DeleteAsync(id));
}
