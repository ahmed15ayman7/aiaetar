using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssessmentService.Dtos;
using Aiaetar.Services.Services.FileService.Dtos;

namespace Aiaetar.Services.Services.AssessmentService;

// Every call names the assessment: a measurement has no life outside it.
public interface IMeasurementService
{
    Task<ServiceResult<MeasurementDto>> GetAsync(Guid assessmentId);
    Task<ServiceResult<MeasurementDto>> OpenAsync(Guid callerId, Guid assessmentId);
    Task<ServiceResult<MeasurementDto>> AnswerAsync(Guid assessmentId, AnswerQuestionsDto dto);
    Task<ServiceResult<MeasurementDto>> CloseAsync(Guid callerId, Guid assessmentId);
    Task<ServiceResult<MeasurementDto>> ReopenAsync(Guid callerId, Guid assessmentId);
    Task<ServiceResult<MeasurementDto>> AddSignedCopyAsync(Guid assessmentId, SignedCopyDto dto);

    // The whole form, or one party's questions to hand over (Owner, Operator, Facilities or All).
    Task<ServiceResult<FileDownload>> GetReportAsync(Guid assessmentId, string? party);
}
