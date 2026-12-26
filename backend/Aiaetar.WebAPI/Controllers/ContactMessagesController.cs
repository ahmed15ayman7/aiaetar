using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ContactMessageService;
using Aiaetar.Services.Services.ContactMessageService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The reader for the public contact form: a message nobody can read is a message nobody answers. Same permission as
// the settings screens, because it is an institute inbox rather than anyone's personal one.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/contact-messages")]
[Authorize(Policy = Permissions.SettingsManage)]
public class ContactMessagesController(IContactMessageService messages) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> List([FromQuery] ContactMessageQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<ContactMessageProfileDto>>(await messages.GetAsync(query));

    [HttpGet("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(Guid id) =>
        new ResultActionResult<ContactMessageDetailsDto>(await messages.GetAsync(id));

    [HttpPost("{id:guid}/handled")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MarkHandled(Guid id) =>
        new ResultActionResult<ContactMessageDetailsDto>(await messages.MarkHandledAsync(User.GetUserId(), id));

    // The diploma registrations as Excel. A POST because it carries a 2FA code.
    [HttpPost("registrations/export")]
    [Authorize(Policy = Permissions.ReportsExport)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ExportRegistrations([FromBody] ExportRegistrationsDto dto) =>
        new FileResultActionResult(await messages.ExportRegistrationsAsync(User.GetUserId(), dto));
}
