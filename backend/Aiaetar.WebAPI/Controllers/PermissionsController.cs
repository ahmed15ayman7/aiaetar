using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.UserService;
using Aiaetar.Services.Services.UserService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

[ApiController]
[LiveData]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/permissions")]
[Authorize(Policy = Permissions.UsersManage)]
public class PermissionsController(IUserService userService) : ControllerBase
{
    // The permission catalog and role templates, for the user-access screen.
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult GetCatalog() => new ResultActionResult<PermissionCatalogDto>(userService.GetCatalog());
}
