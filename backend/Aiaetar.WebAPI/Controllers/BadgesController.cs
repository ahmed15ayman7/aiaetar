using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.BadgeService;
using Aiaetar.Services.Services.BadgeService.Dtos;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

// The qualification badges register. A badge is drafted against the eight conditions of the guide, each with its
// evidence; nothing can be submitted until all eight are attached, and the draft's author can never approve it.
[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/badges")]
public class BadgesController(IBadgeService badgeService, IFileService fileService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.BadgesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] BadgeQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<BadgeProfileDto>>(await badgeService.GetAllAsync(query));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.BadgesView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<BadgeDetailsDto>(await badgeService.GetDetailsAsync(id));

    [HttpPost]
    [Authorize(Policy = Permissions.BadgesDraft)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create([FromBody] CreateBadgeDto dto) =>
        new ResultActionResult<BadgeDetailsDto>(await badgeService.CreateAsync(User.GetUserId(), dto));

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.BadgesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateBadgeDto dto) =>
        new ResultActionResult<BadgeDetailsDto>(await badgeService.UpdateAsync(User.GetUserId(), id, dto));

    // The evidence for one of the eight conditions, filed by its position in the guide.
    [HttpPost("{id:guid}/conditions/{position:int}")]
    [Authorize(Policy = Permissions.BadgesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CompleteCondition(Guid id, int position, [FromBody] CompleteBadgeConditionDto dto) =>
        new ResultActionResult<BadgeDetailsDto>(await badgeService.CompleteConditionAsync(User.GetUserId(), id, position, dto));

    [HttpPost("{id:guid}/submit")]
    [Authorize(Policy = Permissions.BadgesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Submit(Guid id) =>
        new ResultActionResult<BadgeDetailsDto>(await badgeService.SubmitAsync(User.GetUserId(), id));

    [HttpPost("{id:guid}/approve")]
    [Authorize(Policy = Permissions.BadgesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Approve(Guid id, [FromBody] ApproveBadgeDto dto) =>
        new ResultActionResult<BadgeDetailsDto>(await badgeService.ApproveAsync(User.GetUserId(), id, dto));

    // Renewal: the same number and the same QR code, a new version, another twelve months.
    [HttpPost("{id:guid}/renew")]
    [Authorize(Policy = Permissions.BadgesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Renew(Guid id, [FromBody] ApproveBadgeDto dto) =>
        new ResultActionResult<BadgeDetailsDto>(await badgeService.RenewAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/suspend")]
    [Authorize(Policy = Permissions.BadgesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Suspend(Guid id, [FromBody] SuspendBadgeDto dto) =>
        new ResultActionResult<BadgeDetailsDto>(await badgeService.SuspendAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/reinstate")]
    [Authorize(Policy = Permissions.BadgesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Reinstate(Guid id) =>
        new ResultActionResult<BadgeDetailsDto>(await badgeService.ReinstateAsync(User.GetUserId(), id));

    // Withdrawal opens the facility's fourteen days to take the badge down from its channels.
    [HttpPost("{id:guid}/withdraw")]
    [Authorize(Policy = Permissions.BadgesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Withdraw(Guid id, [FromBody] WithdrawBadgeDto dto) =>
        new ResultActionResult<BadgeDetailsDto>(await badgeService.WithdrawAsync(User.GetUserId(), id, dto));

    // The facility tells us the withdrawn badge is down from its channels and print.
    [HttpPost("{id:guid}/removal-confirmed")]
    [Authorize(Policy = Permissions.BadgesApprove)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ConfirmRemoval(Guid id) =>
        new ResultActionResult<BadgeDetailsDto>(await badgeService.ConfirmRemovalAsync(User.GetUserId(), id));

    // The evidence file for a condition is uploaded here first, then its id is sent with the condition.
    [HttpPost("files")]
    [Authorize(Policy = Permissions.BadgesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> UploadEvidence(IFormFile file)
    {
        await using var content = file.OpenReadStream();
        return new ResultActionResult<StoredFileDto>(await fileService.UploadDocumentAsync(content, file.FileName, User.GetUserId()));
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.BadgesDraft)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id) =>
        new ResultActionResult(await badgeService.DeleteAsync(id));
}
