using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ContactMessageService;
using Aiaetar.Services.Services.ContactMessageService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The public contact form. No account, no session: a rate limit per address, and the same answer whether the message
// was stored or a bot filled the hidden field.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/contact")]
[AllowAnonymous]
[NoIndex]
public class PublicContactController(IContactMessageService messages) : ControllerBase
{
    [HttpPost]
    [EnableRateLimiting(RateLimitingExtension.ContactPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Send([FromBody] CreateContactMessageDto dto) =>
        new ResultActionResult(await messages.SubmitAsync(dto));
}
