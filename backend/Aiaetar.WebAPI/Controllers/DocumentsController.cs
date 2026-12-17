using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.DocumentService;
using Aiaetar.Services.Services.DocumentService.Dtos;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The rest of the document register: the results transcript, the professional assessment report, and the four
// reports the institute prepares outside the system and uploads. Same lifecycle and the same public page idea as
// certificates and badges.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/documents")]
public class DocumentsController(IDocumentService documentService, IFileService fileService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.DocumentsView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] DocumentQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<DocumentProfileDto>>(await documentService.GetAllAsync(query));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.DocumentsView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<DocumentDetailsDto>(await documentService.GetDetailsAsync(id));

    [HttpPost]
    [Authorize(Policy = Permissions.DocumentsDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create([FromBody] CreateDocumentDto dto) =>
        new ResultActionResult<DocumentDetailsDto>(await documentService.CreateAsync(User.GetUserId(), dto));

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.DocumentsDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateDocumentDto dto) =>
        new ResultActionResult<DocumentDetailsDto>(await documentService.UpdateAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/submit")]
    [Authorize(Policy = Permissions.DocumentsDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Submit(Guid id) =>
        new ResultActionResult<DocumentDetailsDto>(await documentService.SubmitAsync(User.GetUserId(), id));

    [HttpPost("{id:guid}/approve")]
    [Authorize(Policy = Permissions.DocumentsApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Approve(Guid id, [FromBody] ApproveDocumentDto dto) =>
        new ResultActionResult<DocumentDetailsDto>(await documentService.ApproveAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/withdraw")]
    [Authorize(Policy = Permissions.DocumentsApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Withdraw(Guid id, [FromBody] WithdrawDocumentDto dto) =>
        new ResultActionResult<DocumentDetailsDto>(await documentService.WithdrawAsync(User.GetUserId(), id, dto));

    // The report itself, for the four kinds prepared outside the system.
    [HttpPost("files")]
    [RequestSizeLimit(UploadLimits.DocumentRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.DocumentRequestBytes)]
    [Authorize(Policy = Permissions.DocumentsDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> UploadSource(IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<StoredFileDto>(await fileService.UploadDocumentAsync(content, file.FileName, User.GetUserId()));
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.DocumentsDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await documentService.DeleteAsync(id));
}
