using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.PasskeyService.Dtos;
using Aiaetar.Services.Services.StepUpService.Dtos;

namespace Aiaetar.Services.Services.StepUpService;

// Scope: approving, revoking, confirming payments and exporting each ask for the 2FA code again, on top of a
// multi-factor session — the cost of letting a session last a full day.
public interface IStepUpService
{
    // Ok when the code is the user's current authenticator code, or one VerifyPasskeyAsync gave them; a failure result otherwise, ready to return.
    Task<ServiceResult> VerifyAsync(Guid userId, string? code);

    // The passkey alternative to typing the code: the browser's answer to auth/login/passkey/options, from a passkey on
    // this user's own account, for a code VerifyAsync takes once within two minutes.
    Task<ServiceResult<StepUpCodeDto>> VerifyPasskeyAsync(Guid userId, PasskeyLoginDto dto);
}
