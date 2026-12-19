using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.UserService;
using Aiaetar.Services.Services.UserService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

[ApiController]
[LiveData]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/users")]
[Authorize(Policy = Permissions.UsersManage)]
public class UsersController(IUserService userService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] UserQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<UserProfileDto>>(await userService.GetAllAsync(query));

    [HttpGet("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<UserDetailsDto>(await userService.GetDetailsAsync(id));

    [HttpPost]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create([FromBody] CreateUserDto dto) =>
        new ResultActionResult<UserDetailsDto>(await userService.CreateAsync(User.GetUserId(), dto));

    [HttpPut("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateUserDto dto) =>
        new ResultActionResult<UserDetailsDto>(await userService.UpdateAsync(User.GetUserId(), id, dto));

    [HttpPut("{id:guid}/permissions")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdatePermissions(Guid id, [FromBody] UpdateUserPermissionsDto dto) =>
        new ResultActionResult<UserDetailsDto>(await userService.UpdatePermissionsAsync(User.GetUserId(), id, dto));

    // For a lost phone: the user sets 2FA up again at their next sign-in.
    [HttpPost("{id:guid}/2fa/reset")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ResetTwoFactor(Guid id) =>
        new ResultActionResult(await userService.ResetTwoFactorAsync(User.GetUserId(), id));

    // A new 48-hour invitation link, for someone who hasn't chosen a password yet.
    [HttpPost("{id:guid}/invitation")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ResendInvitation(Guid id) =>
        new ResultActionResult(await userService.ResendInvitationAsync(User.GetUserId(), id));
}
