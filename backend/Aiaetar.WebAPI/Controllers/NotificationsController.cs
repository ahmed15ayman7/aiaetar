using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.NotificationService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Email templates (settings) and the send log.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/notifications")]
public class NotificationsController(IEmailTemplateService templateService, IEmailOutboxService outboxService) : ControllerBase
{
    [HttpGet("templates")]
    [Authorize(Policy = Permissions.SettingsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTemplates() =>
        new ResultActionResult<IReadOnlyList<EmailTemplateProfileDto>>(await templateService.GetAllAsync());

    [HttpGet("templates/{key}")]
    [Authorize(Policy = Permissions.SettingsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTemplate(string key) =>
        new ResultActionResult<EmailTemplateDetailsDto>(await templateService.GetAsync(key));

    [HttpPut("templates/{key}")]
    [Authorize(Policy = Permissions.SettingsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> UpdateTemplate(string key, [FromBody] UpdateEmailTemplateDto dto) =>
        new ResultActionResult<EmailTemplateDetailsDto>(await templateService.UpdateAsync(User.GetUserId(), key, dto));

    [HttpPost("templates/{key}/reset")]
    [Authorize(Policy = Permissions.SettingsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ResetTemplate(string key) =>
        new ResultActionResult<EmailTemplateDetailsDto>(await templateService.ResetAsync(User.GetUserId(), key));

    // The saved wording, or an unsaved draft in the body, rendered with sample values.
    [HttpPost("templates/{key}/preview")]
    [Authorize(Policy = Permissions.SettingsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> PreviewTemplate(string key, [FromBody] UpdateEmailTemplateDto? draft) =>
        new ResultActionResult<EmailPreviewDto>(await templateService.PreviewAsync(key, draft));

    // "سجل الإرسال": who was sent what, and what failed.
    [HttpGet("emails")]
    [Authorize(Policy = Permissions.AuditView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEmails([FromQuery] EmailMessageQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<EmailMessageDto>>(await outboxService.GetLogAsync(query));

    [HttpPost("emails/{id:guid}/retry")]
    [Authorize(Policy = Permissions.SettingsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RetryEmail(Guid id) =>
        new ResultActionResult<EmailMessageDto>(await outboxService.RetryAsync(User.GetUserId(), id));
}
