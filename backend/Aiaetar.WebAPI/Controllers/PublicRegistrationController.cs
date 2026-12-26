using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Services.RegistrationService;
using Aiaetar.Services.Services.RegistrationService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Public on purpose: a program's registration page on the website, and the form on it. Sending is limited per
// address like the contact form.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/registration/{slug}")]
[AllowAnonymous]
[NoIndex]
public class PublicRegistrationController(IRegistrationService registrations) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(string slug) =>
        new ResultActionResult<PublicRegistrationPageDto>(await registrations.GetPublicPageAsync(slug));

    [HttpPost]
    [EnableRateLimiting(RateLimitingExtension.ContactPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Send(string slug, [FromBody] CreateRegistrationDto dto) =>
        new ResultActionResult(await registrations.SubmitAsync(slug, dto));
}
