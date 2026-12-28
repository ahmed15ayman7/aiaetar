using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.FileService;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Receipts and supporting documents. Who may open which bucket is decided per file in FileService.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/files")]
[Authorize(Policy = PortalPolicies.Staff)]
public class FilesController(IFileService fileService) : ControllerBase
{
    [HttpGet("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Download(Guid id) =>
        new FileResultActionResult(await fileService.OpenAsync(User.GetUserId(), id));
}
