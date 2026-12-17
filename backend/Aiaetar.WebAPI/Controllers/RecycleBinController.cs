using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.RecycleBinService;
using Aiaetar.Services.Services.RecycleBinService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The CEO's recycle bin: what every register deleted, to restore or delete for good (with the 2FA code).
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/recycle-bin")]
[Authorize(Policy = Permissions.RecycleBin)]
public class RecycleBinController(IRecycleBinService recycleBinService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll() =>
        new ResultActionResult<List<RecycleBinItemDto>>(await recycleBinService.GetAllAsync());

    [HttpPost("{kind}/{id:guid}/restore")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Restore(string kind, Guid id) =>
        new ResultActionResult(await recycleBinService.RestoreAsync(kind, id));

    // POST, not DELETE: it carries the 2FA code in its body.
    [HttpPost("{kind}/{id:guid}/purge")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Purge(string kind, Guid id, [FromBody] PurgeRecycleBinItemDto dto) =>
        new ResultActionResult(await recycleBinService.PurgeAsync(User.GetUserId(), kind, id, dto));
}
