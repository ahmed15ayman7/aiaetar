using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Services.InAppNotificationService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The bell: a person's own notifications, and nothing else. Any signed-in staff member reads their own; there is no
// permission to hold, and the caller's id filters every query inside the specification, not here.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/notifications/in-app")]
[Authorize]
public class InAppNotificationsController(IInAppNotificationService notifications) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] bool unreadOnly = false, [FromQuery] int pageIndex = 1, [FromQuery] int pageSize = 20) =>
        new ResultActionResult<PaginatedResultDto<InAppNotificationProfileDto>>(await notifications.ListAsync(
            User.GetUserId(), unreadOnly, new PaginationSpecification { PageIndex = pageIndex, PageSize = pageSize }));

    [HttpGet("unread-count")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUnreadCount() =>
        new ResultActionResult<int>(await notifications.UnreadCountAsync(User.GetUserId()));

    [HttpPost("{id:guid}/read")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MarkRead(Guid id) =>
        new ResultActionResult(await notifications.MarkReadAsync(User.GetUserId(), id));

    [HttpPost("read-all")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> MarkAllRead() =>
        new ResultActionResult(await notifications.MarkAllReadAsync(User.GetUserId()));
}
