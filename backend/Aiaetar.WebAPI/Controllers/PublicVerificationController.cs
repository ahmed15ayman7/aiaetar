using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Services.VerificationService;
using Aiaetar.Services.Services.VerificationService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Public on purpose: the verification page behind every certificate's QR code. It never returns an ID number,
// a phone or a photo; every check is logged with a masked IP; it runs under the stricter verify rate limit, and
// after repeated failed checks the service asks for a human check (Turnstile).
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/verify")]
[AllowAnonymous]
[EnableRateLimiting(RateLimitingExtension.VerifyPolicy)]
[NoIndex]
public class PublicVerificationController(IVerificationService verificationService) : ControllerBase
{
    // The QR code: /verify/{code} on the site calls this.
    [HttpGet("{code}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status428PreconditionRequired)]
    public async Task<IActionResult> Verify(string code) =>
        new ResultActionResult<VerificationResultDto>(await verificationService.VerifyCodeAsync(code, HttpContext.GetVerificationContext()));

    // Without the QR: a serial or an ID number, with the first name.
    [HttpPost("search")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status428PreconditionRequired)]
    public async Task<IActionResult> Search([FromBody] VerificationSearchDto dto) =>
        new ResultActionResult<VerificationSearchResultDto>(await verificationService.SearchAsync(dto, HttpContext.GetVerificationContext()));

    // Upload the PDF itself: matched by its SHA-256, never stored.
    [HttpPost("pdf")]
    [RequestSizeLimit(UploadLimits.DocumentRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.DocumentRequestBytes)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> VerifyPdf(IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<VerificationResultDto>(await verificationService.VerifyPdfAsync(content, HttpContext.GetVerificationContext()));
    }

    // Valid and expired certificates only. lang=en is the English copy of a certificate uploaded in both languages.
    [HttpGet("{code}/pdf")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DownloadPdf(string code, [FromQuery] string? lang) =>
        new FileResultActionResult(await verificationService.GetPdfAsync(code, english: lang == "en"));

    // The watermarked preview image.
    [HttpGet("{code}/preview")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Preview(string code) =>
        new FileResultActionResult(await verificationService.GetPreviewAsync(code), inline: true);

    // "بدل فاقد": always the same answer; a 24-hour link goes to the email on file if the number is registered.
    [HttpPost("lost-certificates")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> LostCertificates([FromBody] LostCertificatesRequestDto dto) =>
        new ResultActionResult(await verificationService.RequestLostCertificatesAsync(dto, HttpContext.GetVerificationContext()));

    // The page that link opens.
    [HttpGet("holder/{token}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> HolderCertificates(string token) =>
        new ResultActionResult<VerificationSearchResultDto>(await verificationService.GetHolderCertificatesAsync(token));

    // "بلّغ المعهد": multipart name, organization, email, note, triedValue, and optionally the file as "file".
    [HttpPost("reports")]
    [RequestSizeLimit(UploadLimits.DocumentRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.DocumentRequestBytes)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    public async Task<IActionResult> Report([FromForm] CreateVerificationReportDto dto, IFormFile? file)
    {
        await using var content = file?.OpenReadStream();
        return new ResultActionResult<VerificationReportDetailsDto>(
            await verificationService.SubmitReportAsync(dto, content, file?.FileName, HttpContext.GetVerificationContext()));
    }
}
