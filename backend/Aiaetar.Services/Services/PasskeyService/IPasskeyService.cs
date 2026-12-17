using Aiaetar.Data.Entities;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.PasskeyService.Dtos;

namespace Aiaetar.Services.Services.PasskeyService;

// Passkeys on an account: added from the account page, used to sign in without a password or 2FA code.
public interface IPasskeyService
{
    Task<ServiceResult<List<PasskeyDto>>> GetAllAsync(Guid userId);
    Task<ServiceResult<PasskeyOptionsDto>> BeginAddAsync(Guid userId);
    Task<ServiceResult<List<PasskeyDto>>> AddAsync(Guid userId, AddPasskeyDto dto);
    Task<ServiceResult<List<PasskeyDto>>> RemoveAsync(Guid userId, string id);

    Task<ServiceResult<PasskeyOptionsDto>> BeginSignInAsync();

    // The account the browser's answer proves, or a failure ready to return. AuthService opens the session.
    Task<ServiceResult<User>> VerifySignInAsync(PasskeyLoginDto dto);
}
