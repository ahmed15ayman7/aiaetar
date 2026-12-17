using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.BadgeService.Dtos;

namespace Aiaetar.Services.Services.BadgeService;

public interface IBadgeService
{
    Task<ServiceResult<PaginatedResultDto<BadgeProfileDto>>> GetAllAsync(BadgeQueryDto query);
    Task<ServiceResult<BadgeDetailsDto>> GetDetailsAsync(Guid id);
    Task<ServiceResult<BadgeDetailsDto>> CreateAsync(Guid callerId, CreateBadgeDto dto);
    Task<ServiceResult<BadgeDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdateBadgeDto dto);
    Task<ServiceResult<BadgeDetailsDto>> CompleteConditionAsync(Guid callerId, Guid id, int position, CompleteBadgeConditionDto dto);
    Task<ServiceResult<BadgeDetailsDto>> SubmitAsync(Guid callerId, Guid id);
    Task<ServiceResult<BadgeDetailsDto>> ApproveAsync(Guid callerId, Guid id, ApproveBadgeDto dto);
    Task<ServiceResult<BadgeDetailsDto>> RenewAsync(Guid callerId, Guid id, ApproveBadgeDto dto);
    Task<ServiceResult<BadgeDetailsDto>> SuspendAsync(Guid callerId, Guid id, SuspendBadgeDto dto);
    Task<ServiceResult<BadgeDetailsDto>> ReinstateAsync(Guid callerId, Guid id);
    Task<ServiceResult<BadgeDetailsDto>> WithdrawAsync(Guid callerId, Guid id, WithdrawBadgeDto dto);
    Task<ServiceResult<BadgeDetailsDto>> ConfirmRemovalAsync(Guid callerId, Guid id);
    Task<ServiceResult<PublicBadgeDto>> VerifyAsync(string code);
    Task<ServiceResult> DeleteAsync(Guid id);
}
