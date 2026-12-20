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

    // Questions the public assistant could not answer, the most asked first. Dismissing one deletes it.
    Task<ServiceResult<PaginatedResultDto<UnansweredQuestionDto>>> GetUnansweredAsync(int pageIndex, int pageSize);
    Task<ServiceResult> DismissUnansweredAsync(Guid id);
}
