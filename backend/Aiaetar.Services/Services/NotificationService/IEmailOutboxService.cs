using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.NotificationService.Dtos;

namespace Aiaetar.Services.Services.NotificationService;

public interface IEmailOutboxService
{
    // Sends up to batchSize due messages within the daily limit. Returns how many were sent.
    Task<int> DispatchDueAsync(int batchSize, CancellationToken cancellationToken = default);

    Task<ServiceResult<PaginatedResultDto<EmailMessageDto>>> GetLogAsync(EmailMessageQueryDto query);

    // Puts a failed message back in the queue with fresh attempts.
    Task<ServiceResult<EmailMessageDto>> RetryAsync(Guid callerId, Guid id);
}
