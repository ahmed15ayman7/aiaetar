using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.VerificationService;
using Aiaetar.Services.Services.VerificationService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The verification log (CERT-F09) and the reports from the public page, for the CEO and the quality manager.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/verification")]
[Authorize(Policy = Permissions.QualityView)]
public class VerificationController(IVerificationService verificationService) : ControllerBase
{
    [HttpGet("attempts")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAttempts([FromQuery] VerificationAttemptQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<VerificationAttemptDto>>(await verificationService.GetAttemptsAsync(query));

    // The chart on the verifications page: the certificates checked most often in the period.
    [HttpGet("most-verified")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMostVerified([FromQuery] VerifiedCertificatesQueryDto query) =>
        new ResultActionResult<IReadOnlyList<MostVerifiedCertificateDto>>(await verificationService.GetMostVerifiedAsync(query));

    [HttpGet("reports")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetReports([FromQuery] VerificationReportQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<VerificationReportProfileDto>>(await verificationService.GetReportsAsync(query));

    [HttpGet("reports/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetReport(Guid id) =>
        new ResultActionResult<VerificationReportDetailsDto>(await verificationService.GetReportAsync(id));

    // Closing a report is part of looking after the register, so the same quality.view holders do it.
    [HttpPost("reports/{id:guid}/review")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Review(Guid id, [FromBody] ReviewVerificationReportDto dto) =>
        new ResultActionResult<VerificationReportDetailsDto>(await verificationService.ReviewReportAsync(User.GetUserId(), id, dto));
}
