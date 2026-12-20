using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AssistantService.Dtos;
using Aiaetar.Services.Services.VerificationService.Dtos;

namespace Aiaetar.Services.Services.AssistantService;

public interface IAssistantService
{
    Task<ServiceResult<ChatReplyDto>> ChatAsync(ChatRequestDto request, VerificationContext context, CancellationToken cancellationToken);
    Task<ServiceResult<ChatReplyDto>> StaffChatAsync(Guid userId, ChatRequestDto request, CancellationToken cancellationToken);
}
