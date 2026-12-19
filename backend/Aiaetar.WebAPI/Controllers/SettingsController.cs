using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.SettingsService;
using Aiaetar.Services.Services.SettingsService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The institute's own settings, edited from the admin settings screen. settings.manage, like the email templates.
[ApiController]
[LiveData]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/settings")]
public class SettingsController(ISystemSettingsService settingsService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.SettingsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Get() =>
        new ResultActionResult<SystemSettingsDto>(await settingsService.GetAsync());

    [HttpPut]
    [Authorize(Policy = Permissions.SettingsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Update([FromBody] UpdateSystemSettingsDto dto) =>
        new ResultActionResult<SystemSettingsDto>(await settingsService.UpdateAsync(User.GetUserId(), dto));
}
