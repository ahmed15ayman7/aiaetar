using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;

namespace Aiaetar.Services.Services.StepUpService;

public class StepUpService(
    UserManager<User> userManager,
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

        // Wrong codes count toward the same lockout as wrong passwords.
        await userManager.AccessFailedAsync(user);
        logger.LogWarning("Step-up verification failed for user {UserId}", userId);
        return ServiceResult.Fail(localizer["Auth.StepUpFailed"], "Auth.StepUpFailed");
    }
}
