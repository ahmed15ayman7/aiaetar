using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.UserService.Dtos;

namespace Aiaetar.Services.Services.UserService;

public interface IUserService
{
    Task<ServiceResult<PaginatedResultDto<UserProfileDto>>> GetAllAsync(UserQueryDto query);
    Task<ServiceResult<UserDetailsDto>> GetDetailsAsync(Guid id);
    Task<ServiceResult<UserDetailsDto>> CreateAsync(Guid callerId, CreateUserDto dto);
    Task<ServiceResult<UserDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdateUserDto dto);
    Task<ServiceResult<UserDetailsDto>> UpdatePermissionsAsync(Guid callerId, Guid id, UpdateUserPermissionsDto dto);
    Task<ServiceResult> ResetTwoFactorAsync(Guid callerId, Guid id);

    // Sends the invitation again (a new one-hour link), for an account that hasn't chosen a password yet.
    Task<ServiceResult> ResendInvitationAsync(Guid callerId, Guid id);
    ServiceResult<PermissionCatalogDto> GetCatalog();
}
