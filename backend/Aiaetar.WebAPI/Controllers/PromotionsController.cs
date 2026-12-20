using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.PromotionService;
using Aiaetar.Services.Services.PromotionService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// "Activate in real data": called from the test environment (the X-Aiaetar-Environment header), it copies the test
// record into the live database. Each one needs the permission that edits that record in live data.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/promotions")]
public class PromotionsController(IPromotionService promotions) : ControllerBase
{
    [HttpPost("programs/{id:guid}")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Program(Guid id) =>
        new ResultActionResult<PromotionResultDto>(await promotions.PromoteProgramAsync(User.GetUserId(), id));

    [HttpPost("cohorts/{id:guid}")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Cohort(Guid id) =>
        new ResultActionResult<PromotionResultDto>(await promotions.PromoteCohortAsync(User.GetUserId(), id));

    [HttpPost("people/{id:guid}")]
    [Authorize(Policy = Permissions.PeopleManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Person(Guid id) =>
        new ResultActionResult<PromotionResultDto>(await promotions.PromotePersonAsync(User.GetUserId(), id));

    [HttpPost("facilities/{id:guid}")]
    [Authorize(Policy = Permissions.FacilitiesManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Facility(Guid id) =>
        new ResultActionResult<PromotionResultDto>(await promotions.PromoteFacilityAsync(User.GetUserId(), id));

    // Activating puts the issue or article in live data as it is in test, published or not, so it takes the right to publish.
    [HttpPost("issues/{id:guid}")]
    [Authorize(Policy = Permissions.MagazinePublish)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Issue(Guid id) =>
        new ResultActionResult<PromotionResultDto>(await promotions.PromoteIssueAsync(User.GetUserId(), id));

    [HttpPost("articles/{id:guid}")]
    [Authorize(Policy = Permissions.MagazinePublish)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Article(Guid id) =>
        new ResultActionResult<PromotionResultDto>(await promotions.PromoteArticleAsync(User.GetUserId(), id));

    // A certificate or document arrives as a draft for live approval, so drafting is the right it needs.
    [HttpPost("certificates/{id:guid}")]
    [Authorize(Policy = Permissions.CertificatesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Certificate(Guid id) =>
        new ResultActionResult<PromotionResultDto>(await promotions.PromoteCertificateAsync(User.GetUserId(), id));

    [HttpPost("documents/{id:guid}")]
    [Authorize(Policy = Permissions.DocumentsDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Document(Guid id) =>
        new ResultActionResult<PromotionResultDto>(await promotions.PromoteDocumentAsync(User.GetUserId(), id));
}
