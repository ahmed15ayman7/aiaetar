using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssistantService.Dtos;

namespace Aiaetar.Services.Services.AssistantService;

public interface IAssistantService
{
    Task<ServiceResult<ChatReplyDto>> ChatAsync(ChatRequestDto request, CancellationToken cancellationToken);
}
