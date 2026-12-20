using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.PromotionService.Dtos;

namespace Aiaetar.Services.Services.PromotionService;

// "Activate in real data": copies a record made in the test environment into the live database.
public interface IPromotionService
{
    Task<ServiceResult<PromotionResultDto>> PromoteProgramAsync(Guid callerId, Guid id);
    Task<ServiceResult<PromotionResultDto>> PromoteCohortAsync(Guid callerId, Guid id);
    Task<ServiceResult<PromotionResultDto>> PromotePersonAsync(Guid callerId, Guid id);
    Task<ServiceResult<PromotionResultDto>> PromoteFacilityAsync(Guid callerId, Guid id);
    Task<ServiceResult<PromotionResultDto>> PromoteIssueAsync(Guid callerId, Guid id);
    Task<ServiceResult<PromotionResultDto>> PromoteArticleAsync(Guid callerId, Guid id);
    Task<ServiceResult<PromotionResultDto>> PromoteCertificateAsync(Guid callerId, Guid id);
    Task<ServiceResult<PromotionResultDto>> PromoteDocumentAsync(Guid callerId, Guid id);
}
