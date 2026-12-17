using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.IntegrationService;
using Aiaetar.Services.Services.IntegrationService.Dtos;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.ProgramService.Dtos;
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
public class PartnerController(IVerificationService verificationService, IIntegrationService integrations, IProgramService programs) : ControllerBase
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

    // A certificate's state by the serial printed on it: what a facility asks about its own trainees, with no
    // personal data in the answer.
    [HttpGet("certificates/{serial}")]
    [Authorize(AuthenticationSchemes = ApiKeyFormat.Scheme, Policy = ApiScopes.PolicyCertificatesRead)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Certificate(string serial) =>
        new ResultActionResult<PartnerCertificateDto>(await integrations.GetCertificateBySerialAsync(serial));

    // The published catalogue, exactly what the public site shows.
    [HttpGet("programs")]
    [Authorize(AuthenticationSchemes = ApiKeyFormat.Scheme, Policy = ApiScopes.PolicyProgramsRead)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Programs() =>
        new ResultActionResult<IReadOnlyList<PublicProgramDto>>(await programs.GetPublishedAsync());

    // The same answer the public verification page gives, from the same rule: a partner never gets a second opinion.
    [HttpGet("verify/{code}")]
    [Authorize(AuthenticationSchemes = ApiKeyFormat.Scheme, Policy = ApiScopes.PolicyVerificationRead)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Verify(string code) =>
        new ResultActionResult<VerificationResultDto>(await verificationService.VerifyCodeAsync(code, HttpContext.GetVerificationContext()));
}
