using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ReportService;
using Aiaetar.Services.Services.ReportService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The reports screen (R2 start): figures counted from the registers. Read-only, and one permission for reading.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/reports")]
[Authorize(Policy = Permissions.ReportsView)]
public class ReportsController(IReportService reportService) : ControllerBase
{
    [HttpGet("summary")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSummary([FromQuery] ReportsQueryDto query) =>
        new ResultActionResult<ReportsSummaryDto>(await reportService.GetSummaryAsync(query.Year));
}
