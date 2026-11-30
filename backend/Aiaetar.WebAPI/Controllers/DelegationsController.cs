using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.CertificateService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/certificates/delegations")]
[Authorize(Policy = Permissions.CertificatesDelegate)]
public class DelegationsController(IDelegationService delegationService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetActive() =>
        new ResultActionResult<IReadOnlyList<DelegationDto>>(await delegationService.GetActiveAsync());

    [HttpPost]
    [ProducesResponseType(StatusCodes.Status201Created)]
    public async Task<IActionResult> Create([FromBody] CreateDelegationDto dto) =>
        new ResultActionResult<DelegationDto>(await delegationService.CreateAsync(User.GetUserId(), dto));

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Revoke(Guid id) =>
        new ResultActionResult(await delegationService.RevokeAsync(User.GetUserId(), id));
}
