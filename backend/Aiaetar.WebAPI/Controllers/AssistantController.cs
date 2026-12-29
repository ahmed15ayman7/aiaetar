using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.AssistantService;
using Aiaetar.Services.Services.AssistantService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The dashboard's assistant: any signed-in staff member, answered from the staff entries their permissions allow.
// Live, like the bank it reads; rate limited per session, since every message is a paid model call.
[ApiController]
[ApiVersion("1.0")]
[LiveData]
[Route("api/v{version:apiVersion}/assistant")]
[Authorize(Policy = PortalPolicies.Staff)]
public class AssistantController(IAssistantService assistant) : ControllerBase
{
    [HttpPost("chat")]
    [EnableRateLimiting(RateLimitingExtension.StaffAssistantPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Chat([FromBody] ChatRequestDto dto, CancellationToken cancellationToken) =>
        new ResultActionResult<ChatReplyDto>(await assistant.StaffChatAsync(User.GetUserId(), dto, cancellationToken));
}
