using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Services.ProgramService;

public interface IEnrollmentService
{
    Task<ServiceResult<PaginatedResultDto<EnrollmentProfileDto>>> GetAllAsync(EnrollmentQueryDto query);
    Task<ServiceResult<EnrollmentDetailsDto>> GetDetailsAsync(Guid id);

    // Registers a person in a cohort; they gain the Trainee role if they didn't hold it.
    Task<ServiceResult<EnrollmentDetailsDto>> RegisterAsync(Guid callerId, Guid cohortId, CreateEnrollmentDto dto);
    Task<ServiceResult<EnrollmentDetailsDto>> UpdateDiscountAsync(Guid id, UpdateDiscountDto dto);

    // Staff recording a transfer; the receipt file is optional (it may have arrived on paper).
    Task<ServiceResult<EnrollmentDetailsDto>> SubmitReceiptAsync(Guid callerId, Guid id, SubmitReceiptDto dto, ReceiptUpload? receipt);

    // A private 14-day link for the trainee to upload the receipt themselves. Making a new one cancels the old one.
    Task<ServiceResult<ReceiptLinkDto>> CreateReceiptLinkAsync(Guid callerId, Guid id);
    Task<ServiceResult<PublicReceiptDto>> GetPublicReceiptAsync(string token);
    Task<ServiceResult<PublicReceiptDto>> SubmitPublicReceiptAsync(string token, SubmitReceiptDto dto, ReceiptUpload receipt);
    Task<ServiceResult<EnrollmentDetailsDto>> ConfirmPaymentAsync(Guid callerId, Guid id, ConfirmPaymentDto dto);
    Task<ServiceResult<EnrollmentDetailsDto>> RejectPaymentAsync(Guid callerId, Guid id, RejectPaymentDto dto);

    // The summary before a bulk confirmation (count, total, amounts that differ, what will be skipped and why).
    Task<ServiceResult<BulkConfirmResultDto>> PreviewBulkConfirmAsync(BulkPreviewDto dto);
    Task<ServiceResult<BulkConfirmResultDto>> BulkConfirmAsync(Guid callerId, BulkConfirmPaymentsDto dto);

    Task<ServiceResult<EnrollmentDetailsDto>> CompleteAsync(Guid id);
    Task<ServiceResult<EnrollmentDetailsDto>> WithdrawAsync(Guid id);
}
