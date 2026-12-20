using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssistantService.Dtos;

namespace Aiaetar.Services.Services.AssistantService;

public interface IKnowledgeService
{
    Task<ServiceResult<PaginatedResultDto<KnowledgeEntryDto>>> GetAllAsync(KnowledgeQueryDto query);
    Task<ServiceResult<KnowledgeEntryDto>> GetAsync(Guid id);
    Task<ServiceResult<KnowledgeEntryDto>> AddAsync(Guid callerId, SaveKnowledgeEntryDto dto);
    Task<ServiceResult<KnowledgeEntryDto>> UpdateAsync(Guid callerId, Guid id, SaveKnowledgeEntryDto dto);
    Task<ServiceResult> DeleteAsync(Guid id);
}
