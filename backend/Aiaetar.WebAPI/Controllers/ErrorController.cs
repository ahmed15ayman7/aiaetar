using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Localization;

using Asp.Versioning;

using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Target of UseExceptionHandler("/error"): the outer safety net for anything that escapes ExceptionMiddleware
// (e.g. a failure after the response started). Public because it serves failed anonymous requests too.
[ApiController]
[AllowAnonymous]
[ApiVersionNeutral]
[ApiExplorerSettings(IgnoreApi = true)]
public class ErrorController(IStringLocalizer<SharedResource> localizer) : ControllerBase
{
    [Route("/error")]
    public IActionResult Error() =>
        new ResultActionResult(ServiceResult.ServerError(localizer[ErrorCodes.ServerError]));
}
