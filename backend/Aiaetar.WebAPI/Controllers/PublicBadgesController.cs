using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Services.BadgeService;
using Aiaetar.Services.Services.BadgeService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Public on purpose: the page behind a badge's QR code. It answers with the facility, the standard, the number,
// the version and the validity only, never the conditions' evidence or anything about people.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/badges")]
[AllowAnonymous]
[EnableRateLimiting(RateLimitingExtension.VerifyPolicy)]
[NoIndex]
public class PublicBadgesController(IBadgeService badgeService) : ControllerBase
{
    [HttpGet("{code}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Verify(string code) =>
        new ResultActionResult<PublicBadgeDto>(await badgeService.VerifyAsync(code));
}
