using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssessmentService.Dtos;
using Aiaetar.Services.Services.FileService.Dtos;

namespace Aiaetar.Services.Services.AssessmentService;

public interface IAssessmentService
{
    Task<ServiceResult<PaginatedResultDto<AssessmentProfileDto>>> GetAllAsync(AssessmentQueryDto query);
    Task<ServiceResult<AssessmentDetailsDto>> GetDetailsAsync(Guid callerId, Guid id);
    Task<ServiceResult<AssessmentDetailsDto>> CreateAsync(Guid callerId, CreateAssessmentDto dto);
    Task<ServiceResult<AssessmentDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdateAssessmentDto dto);
    Task<ServiceResult<AssessmentDetailsDto>> AnswerItemsAsync(Guid callerId, Guid id, AnswerItemsDto dto);
    Task<ServiceResult<AssessmentDetailsDto>> SubmitAsync(Guid callerId, Guid id);
    Task<ServiceResult<AssessmentDetailsDto>> ReviewAsync(Guid callerId, Guid id);
    Task<ServiceResult<AssessmentDetailsDto>> ApproveAsync(Guid callerId, Guid id, ApproveAssessmentDto dto);
    Task<ServiceResult<AssessmentDetailsDto>> ReturnAsync(Guid callerId, Guid id, ReturnAssessmentDto dto);
    Task<ServiceResult<AssessmentDetailsDto>> AddFollowUpAsync(Guid callerId, Guid id, CreateFollowUpDto dto);
    Task<ServiceResult<AssessmentDetailsDto>> CompleteFollowUpAsync(Guid callerId, Guid id, Guid followUpId);
    Task<ServiceResult<FileDownload>> GetReportAsync(Guid callerId, Guid id);
    Task<ServiceResult> DeleteAsync(Guid id);
}
