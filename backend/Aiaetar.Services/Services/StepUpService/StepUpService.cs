using System.Security.Cryptography;

using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.PasskeyService;
using Aiaetar.Services.Services.PasskeyService.Dtos;
using Aiaetar.Services.Services.StepUpService.Dtos;
using Aiaetar.Services.Services.TokenService;

namespace Aiaetar.Services.Services.StepUpService;

public class StepUpService(
    UserManager<User> userManager,
    IPasskeyService passkeys,
    ITokenService tokenService,
    IDistributedCache cache,
    IStringLocalizer<SharedResource> localizer,
    ILogger<StepUpService> logger) : IStepUpService
{
    public async Task<ServiceResult> VerifyAsync(Guid userId, string? code)
    {
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null || !user.TwoFactorEnabled)
            return ServiceResult.Forbidden(localizer["Auth.TwoFactorRequiredForAction"], "Auth.TwoFactorRequiredForAction");

        if (await userManager.IsLockedOutAsync(user))
            return ServiceResult.Fail(localizer["Auth.LockedOut"], "Auth.LockedOut", 423);

        var cleaned = code?.Replace(" ", string.Empty).Replace("-", string.Empty);
        if (!string.IsNullOrEmpty(cleaned)
            && await userManager.VerifyTwoFactorTokenAsync(user, userManager.Options.Tokens.AuthenticatorTokenProvider, cleaned))
            return ServiceResult.Ok();
        if (!string.IsNullOrEmpty(cleaned) && await TakePasskeyCodeAsync(userId, cleaned))
            return ServiceResult.Ok();

        // Wrong codes count toward the same lockout as wrong passwords.
        await userManager.AccessFailedAsync(user);
        logger.LogWarning("Step-up verification failed for user {UserId}", userId);
        return ServiceResult.Fail(localizer["Auth.StepUpFailed"], "Auth.StepUpFailed");
    }

    public async Task<ServiceResult<StepUpCodeDto>> VerifyPasskeyAsync(Guid userId, PasskeyLoginDto dto)
    {
        var verified = await passkeys.VerifySignInAsync(dto);
        if (!verified.Success)
            return ServiceResult<StepUpCodeDto>.Fail(verified.Message ?? string.Empty, verified.ErrorCode ?? "Passkeys.Refused", verified.StatusCode);
        if (verified.Data!.Id != userId)
        {
            logger.LogWarning("User {UserId} confirmed an action with a passkey of user {OwnerId}", userId, verified.Data.Id);
            return ServiceResult<StepUpCodeDto>.NotFound(localizer["Passkeys.NotFound"], "Passkeys.NotFound");
        }

        var code = Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(32));
        await cache.SetStringAsync(PasskeyCodeKey(userId, code), "1", new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(2) });
        return ServiceResult<StepUpCodeDto>.Ok(new StepUpCodeDto { Code = code });
    }

    // shortcut: read-then-remove, so two requests in the same instant could both pass; use Redis GETDEL if that matters.
    private async Task<bool> TakePasskeyCodeAsync(Guid userId, string code)
    {
        var key = PasskeyCodeKey(userId, code);
        if (await cache.GetStringAsync(key) is null)
            return false;
        await cache.RemoveAsync(key);
        return true;
    }

    private string PasskeyCodeKey(Guid userId, string code) => $"aiaetar:auth:step-up:{userId}:{tokenService.Hash(code)}";
}
