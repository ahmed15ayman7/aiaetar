using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.RegistrationService;
using Aiaetar.Services.Services.RegistrationService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Each program's registration page and the requests it received, for whoever runs the programs.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}")]
[Authorize(Policy = Permissions.ProgramsManage)]
public class RegistrationsController(IRegistrationService registrations) : ControllerBase
{
    [HttpGet("registration-pages")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Pages() =>
        new ResultActionResult<IReadOnlyList<RegistrationPageProfileDto>>(await registrations.GetPagesAsync());

    [HttpGet("registration-pages/{programId:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Page(Guid programId) =>
        new ResultActionResult<RegistrationPageDetailsDto>(await registrations.GetPageAsync(programId));

    [HttpPut("registration-pages/{programId:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> SavePage(Guid programId, [FromBody] UpdateRegistrationPageDto dto) =>
        new ResultActionResult<RegistrationPageDetailsDto>(await registrations.SavePageAsync(programId, dto));

    [HttpGet("registration-pages/{programId:guid}/registrations")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> List(Guid programId, [FromQuery] RegistrationQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<RegistrationProfileDto>>(await registrations.GetAsync(programId, query));

    // A POST because it carries a 2FA code.
    [HttpPost("registration-pages/{programId:guid}/registrations/export")]
    [Authorize(Policy = Permissions.ReportsExport)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Export(Guid programId, [FromBody] ExportRegistrationsDto dto) =>
        new FileResultActionResult(await registrations.ExportAsync(User.GetUserId(), programId, dto));

    [HttpGet("registrations/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(Guid id) =>
        new ResultActionResult<RegistrationDetailsDto>(await registrations.GetAsync(id));

    [HttpPut("registrations/{id:guid}/status")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetStatus(Guid id, [FromBody] UpdateRegistrationStatusDto dto) =>
        new ResultActionResult<RegistrationDetailsDto>(await registrations.SetStatusAsync(id, dto));
}
