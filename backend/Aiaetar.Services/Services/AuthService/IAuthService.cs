using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AuthService.Dtos;
using Aiaetar.Services.Services.PasskeyService.Dtos;

namespace Aiaetar.Services.Services.AuthService;

public interface IAuthService
{
    Task<ServiceResult<LoginResultDto>> LoginAsync(LoginDto dto, ClientInfo client);
    Task<ServiceResult<LoginResultDto>> CompleteTwoFactorLoginAsync(TwoFactorLoginDto dto, ClientInfo client);
    Task<ServiceResult<LoginResultDto>> CompletePasskeyLoginAsync(PasskeyLoginDto dto, ClientInfo client);
    Task<ServiceResult<TokenPairDto>> RefreshAsync(RefreshTokenDto dto);
    Task<ServiceResult> LogoutAsync(RefreshTokenDto dto);

    Task<ServiceResult<CurrentUserDto>> GetCurrentUserAsync(Guid userId);
    Task<ServiceResult> ChangePasswordAsync(Guid userId, Guid sessionId, ChangePasswordDto dto);

    // Always the same answer, whether or not the email exists (CLAUDE.md "Security": account enumeration).
    Task<ServiceResult> ForgotPasswordAsync(ForgotPasswordDto dto);

    // Sets a password from an invitation or reset link (48 hours, single use); ends every session.
    Task<ServiceResult> ResetPasswordAsync(ResetPasswordDto dto);

    // "This wasn't me" in a security alert: ends every session of the account and voids pending reset links.
    Task<ServiceResult> NotMeAsync(NotMeDto dto);

    Task<ServiceResult<TwoFactorSetupDto>> GetTwoFactorSetupAsync(Guid userId);
    Task<ServiceResult<TwoFactorEnabledDto>> EnableTwoFactorAsync(Guid userId, Guid sessionId, TwoFactorCodeDto dto, ClientInfo client);
    Task<ServiceResult> DisableTwoFactorAsync(Guid userId, Guid sessionId, TwoFactorCodeDto dto);
    Task<ServiceResult> ResetTwoFactorAsync(Guid userId, Guid sessionId, ResetTwoFactorDto dto);

    // Whether the session an access token belongs to is still open (not signed out, revoked or expired).
    Task<bool> IsSessionLiveAsync(Guid userId, Guid sessionId);
    Task<ServiceResult<RecoveryCodesDto>> RegenerateRecoveryCodesAsync(Guid userId, TwoFactorCodeDto dto);

    Task<ServiceResult<IReadOnlyList<SessionDto>>> GetSessionsAsync(Guid userId, Guid currentSessionId);
    Task<ServiceResult> RevokeSessionAsync(Guid userId, Guid sessionId);
    Task<ServiceResult> RevokeOtherSessionsAsync(Guid userId, Guid currentSessionId);
}
