using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using Asp.Versioning;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.ProgramService.Dtos;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/enrollments")]
public class EnrollmentsController(IEnrollmentService enrollmentService) : ControllerBase
{
    // Registrations and payments. "مستني اعتمادك" = ?paymentStatus=ReceiptSubmitted (oldest receipt first).
    [HttpGet]
    [Authorize(Policy = Permissions.PeopleView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] EnrollmentQueryDto query) =>
        new ResultActionResult<PaginatedResultDto<EnrollmentProfileDto>>(await enrollmentService.GetAllAsync(query));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.PeopleView)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(Guid id) =>
        new ResultActionResult<EnrollmentDetailsDto>(await enrollmentService.GetDetailsAsync(id));

    [HttpPut("{id:guid}/discount")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateDiscount(Guid id, [FromBody] UpdateDiscountDto dto) =>
        new ResultActionResult<EnrollmentDetailsDto>(await enrollmentService.UpdateDiscountAsync(id, dto));

    // Staff recording a transfer the trainee sent another way (scope: "التسجيل اليدوي"). Multipart: paymentRef,
    // paidAmount, and optionally the receipt as "file" (JPEG, PNG or PDF up to 5 MB).
    [HttpPost("{id:guid}/receipt")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [RequestSizeLimit(UploadLimits.ReceiptRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = UploadLimits.ReceiptRequestBytes)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> SubmitReceipt(Guid id, [FromForm] SubmitReceiptDto dto, IFormFile? file)
    {
        await using var content = file?.OpenReadStream();
        var receipt = file is null ? null : new ReceiptUpload(content!, file.FileName);
        return new ResultActionResult<EnrollmentDetailsDto>(await enrollmentService.SubmitReceiptAsync(User.GetUserId(), id, dto, receipt));
    }

    // The trainee's private upload link (14 days). Making a new one cancels the previous link.
    [HttpPost("{id:guid}/receipt-link")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateReceiptLink(Guid id) =>
        new ResultActionResult<ReceiptLinkDto>(await enrollmentService.CreateReceiptLinkAsync(User.GetUserId(), id));

    [HttpPost("{id:guid}/payment/confirm")]
    [Authorize(Policy = Permissions.PaymentsConfirm)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ConfirmPayment(Guid id, [FromBody] ConfirmPaymentDto dto) =>
        new ResultActionResult<EnrollmentDetailsDto>(await enrollmentService.ConfirmPaymentAsync(User.GetUserId(), id, dto));

    [HttpPost("{id:guid}/payment/reject")]
    [Authorize(Policy = Permissions.PaymentsConfirm)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RejectPayment(Guid id, [FromBody] RejectPaymentDto dto) =>
        new ResultActionResult<EnrollmentDetailsDto>(await enrollmentService.RejectPaymentAsync(User.GetUserId(), id, dto));

    [HttpPost("payments/bulk-confirm/preview")]
    [Authorize(Policy = Permissions.PaymentsConfirm)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> PreviewBulkConfirm([FromBody] BulkPreviewDto dto) =>
        new ResultActionResult<BulkConfirmResultDto>(await enrollmentService.PreviewBulkConfirmAsync(dto));

    [HttpPost("payments/bulk-confirm")]
    [Authorize(Policy = Permissions.PaymentsConfirm)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> BulkConfirm([FromBody] BulkConfirmPaymentsDto dto) =>
        new ResultActionResult<BulkConfirmResultDto>(await enrollmentService.BulkConfirmAsync(User.GetUserId(), dto));

    [HttpPost("{id:guid}/complete")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Complete(Guid id) =>
        new ResultActionResult<EnrollmentDetailsDto>(await enrollmentService.CompleteAsync(id));

    [HttpPost("{id:guid}/withdraw")]
    [Authorize(Policy = Permissions.ProgramsManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Withdraw(Guid id) =>
        new ResultActionResult<EnrollmentDetailsDto>(await enrollmentService.WithdrawAsync(id));
}
