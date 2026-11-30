using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.ProgramService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Public on purpose: the trainee's receipt upload page, reached only through the private link staff send them.
// The 32-byte token is the credential; unknown, expired and already-paid links all answer the same 404. Under the
// stricter verify rate limit, since each request is a token guess.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/receipts")]
[AllowAnonymous]
[EnableRateLimiting(RateLimitingExtension.VerifyPolicy)]
public class PublicReceiptsController(IEnrollmentService enrollmentService) : ControllerBase
{
    [HttpGet("{token}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(string token) =>
        new ResultActionResult<PublicReceiptDto>(await enrollmentService.GetPublicReceiptAsync(token));

    // Multipart: paymentRef, paidAmount, and the receipt as "file" (required).
    [HttpPost("{token}")]
    [RequestSizeLimit(UploadLimits.ReceiptRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.ReceiptRequestBytes)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Submit(string token, [FromForm] SubmitReceiptDto dto, IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<PublicReceiptDto>(
            await enrollmentService.SubmitPublicReceiptAsync(token, dto, new ReceiptUpload(content, file.FileName)));
    }
}
