using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.NotificationService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Public on purpose: the unsubscribe link in trainee emails. The signed token is the credential and only ever opts
// that one person out. GET shows the state without changing it (mail scanners follow links); POST unsubscribes, and
// is also what mail apps call for one-click unsubscribe (RFC 8058).
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/email")]
[AllowAnonymous]
[EnableRateLimiting(RateLimitingExtension.VerifyPolicy)]
[NoIndex]
public class PublicEmailController(IEmailPreferenceService preferenceService) : ControllerBase
{
    [HttpGet("unsubscribe/{token}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(string token) =>
        new ResultActionResult<EmailSubscriptionDto>(await preferenceService.GetAsync(token));

    [HttpPost("unsubscribe/{token}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Unsubscribe(string token) =>
        new ResultActionResult<EmailSubscriptionDto>(await preferenceService.UnsubscribeAsync(token));
}
