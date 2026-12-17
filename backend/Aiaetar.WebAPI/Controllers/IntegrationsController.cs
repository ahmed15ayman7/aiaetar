using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.IntegrationService;
using Aiaetar.Services.Services.IntegrationService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The integrations screen: which parties may call the system with a key, and which keys they hold. The key itself is
// in the answer to the call that created it and nowhere else afterwards.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/integrations")]
public class IntegrationsController(IIntegrationService integrations) : ControllerBase
{
    [HttpGet("clients")]
    [Authorize(Policy = Permissions.IntegrationsView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetClients() =>
        new ResultActionResult<IReadOnlyList<ApiClientDto>>(await integrations.GetClientsAsync());

    [HttpPost("clients")]
    [Authorize(Policy = Permissions.IntegrationsManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateClient([FromBody] CreateApiClientDto dto) =>
        new ResultActionResult<ApiClientDto>(await integrations.CreateClientAsync(User.GetUserId(), dto));

    [HttpPut("clients/{clientId:guid}")]
    [Authorize(Policy = Permissions.IntegrationsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateClient(Guid clientId, [FromBody] UpdateApiClientDto dto) =>
        new ResultActionResult<ApiClientDto>(await integrations.UpdateClientAsync(User.GetUserId(), clientId, dto));

    [HttpGet("clients/{clientId:guid}/keys")]
    [Authorize(Policy = Permissions.IntegrationsView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetKeys(Guid clientId) =>
        new ResultActionResult<IReadOnlyList<ApiKeyDto>>(await integrations.GetKeysAsync(clientId));

    [HttpPost("clients/{clientId:guid}/keys")]
    [Authorize(Policy = Permissions.IntegrationsManage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateKey(Guid clientId, [FromBody] CreateApiKeyDto dto) =>
        new ResultActionResult<CreatedApiKeyDto>(await integrations.CreateKeyAsync(User.GetUserId(), clientId, dto));

    [HttpPost("clients/{clientId:guid}/keys/{keyId:guid}/revoke")]
    [Authorize(Policy = Permissions.IntegrationsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RevokeKey(Guid clientId, Guid keyId) =>
        new ResultActionResult(await integrations.RevokeKeyAsync(User.GetUserId(), clientId, keyId));
}
