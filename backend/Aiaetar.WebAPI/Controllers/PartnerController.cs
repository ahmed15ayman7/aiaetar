using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.IntegrationService;
using Aiaetar.Services.Services.IntegrationService.Dtos;
using Aiaetar.Services.Services.VerificationService;
using Aiaetar.Services.Services.VerificationService.Dtos;
using Aiaetar.WebAPI.Authentication;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The partner API, versioned like the rest of the system but behind its own scheme: a key, never a staff token. Each
// endpoint names the scope it needs, so a key that was not granted that scope is refused before anything is read.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/partner")]
[Authorize(AuthenticationSchemes = ApiKeyFormat.Scheme)]
public class PartnerController(IVerificationService verificationService) : ControllerBase
{
    // What this key is and what it may do: how a party checks its own access after being given a key.
    [HttpGet("me")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult Me() => Ok(new
    {
        success = true,
        data = new
        {
            client = User.FindFirst(ApiKeyAuthenticationHandler.ClientClaim)?.Value,
            name = User.Identity?.Name,
            scopes = User.FindAll(ApiKeyAuthenticationHandler.ScopeClaim).Select(x => x.Value).ToArray(),
        },
    });

    // The same answer the public verification page gives, from the same rule: a partner never gets a second opinion.
    [HttpGet("verify/{code}")]
    [Authorize(AuthenticationSchemes = ApiKeyFormat.Scheme, Policy = ApiScopes.PolicyVerificationRead)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Verify(string code) =>
        new ResultActionResult<VerificationResultDto>(await verificationService.VerifyCodeAsync(code, HttpContext.GetVerificationContext()));
}
