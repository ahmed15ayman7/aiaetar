using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AuditService;
using Aiaetar.Services.Services.AuditService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The audit page, and the "السجل" tab of any record (?entity=Certificate&entityId=...). Read-only: entries are
// written by the system and can't be changed.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/audit")]
[Authorize(Policy = Permissions.AuditView)]
public class AuditController(IAuditService auditService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Get([FromQuery] AuditQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<AuditEntryDto>>(await auditService.GetAsync(query));
}
