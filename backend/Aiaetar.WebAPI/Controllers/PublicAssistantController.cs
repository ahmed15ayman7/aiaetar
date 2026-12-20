using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Services.AssistantService;
using Aiaetar.Services.Services.AssistantService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The site's assistant. Deliberately public (visitors have no account), so it is rate limited per address, the
// conversation is capped by ChatRequestDtoValidator, and it reads only the published, non-staff knowledge base.
[ApiController]
[ApiVersion("1.0")]
[LiveData]
[Route("api/v{version:apiVersion}/public/assistant")]
[AllowAnonymous]
[NoIndex]
public class PublicAssistantController(IAssistantService assistant) : ControllerBase
{
    [HttpPost("chat")]
    [EnableRateLimiting(RateLimitingExtension.AssistantPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Chat([FromBody] ChatRequestDto dto, CancellationToken cancellationToken) =>
        new ResultActionResult<ChatReplyDto>(await assistant.ChatAsync(dto, HttpContext.GetVerificationContext(), cancellationToken));
}
