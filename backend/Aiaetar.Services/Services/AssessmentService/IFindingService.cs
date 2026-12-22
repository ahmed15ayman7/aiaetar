using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssessmentService.Dtos;

namespace Aiaetar.Services.Services.AssessmentService;

public interface IFindingService
{
    Task<ServiceResult<PaginatedResultDto<FindingDto>>> GetAllAsync(Guid callerId, FindingQueryDto query);
    Task<ServiceResult<FindingDto>> GetDetailsAsync(Guid callerId, Guid id);
    Task<ServiceResult<FindingDto>> CreateAsync(Guid callerId, CreateFindingDto dto);
    Task<ServiceResult<FindingDto>> UpdateAsync(Guid callerId, Guid id, UpdateFindingDto dto);
    Task<ServiceResult<FindingDto>> ResolveAsync(Guid callerId, Guid id, ResolveFindingDto dto);
    Task<ServiceResult<FindingDto>> VerifyAsync(Guid callerId, Guid id, VerifyFindingDto dto);
    Task<ServiceResult> DeleteAsync(Guid id);
}
