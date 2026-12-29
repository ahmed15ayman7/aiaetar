using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

using Asp.Versioning;

using Aiaetar.Services.Services.DocumentService;
using Aiaetar.Services.Services.DocumentService.Dtos;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// Public on purpose: the page behind a document's QR code. It answers with what the document is, who holds it,
// its number and its validity, plus a manual's own PDF, and nothing else.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/public/documents")]
[AllowAnonymous]
[EnableRateLimiting(RateLimitingExtension.VerifyPolicy)]
[NoIndex]
public class PublicDocumentsController(IDocumentService documentService) : ControllerBase
{
    [HttpGet("{code}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Verify(string code) =>
        new ResultActionResult<PublicDocumentDto>(await documentService.VerifyAsync(code));

    // A manual in force, in one language. Every other kind, and a withdrawn manual, answers 404.
    [HttpGet("{code}/file")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> File(string code, [FromQuery] string? lang) =>
        new FileResultActionResult(await documentService.GetPublicFileAsync(code, arabic: lang == "ar"));
}
