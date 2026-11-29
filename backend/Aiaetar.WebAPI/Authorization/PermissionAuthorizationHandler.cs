using Microsoft.AspNetCore.Authorization;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.PermissionService;
using Aiaetar.Services.Services.TokenService;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Authorization;

// Checks live state, not a claim: a permission removed or an account deactivated stops working on the next
// request, not when the access token expires (feature prompt Rule 6).
public class PermissionAuthorizationHandler(
    IPermissionService permissionService,
    ILogger<PermissionAuthorizationHandler> logger) : AuthorizationHandler<PermissionRequirement>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, PermissionRequirement requirement)
    {
        if (context.User.GetUserIdOrNull() is not { } userId)
            return;

        var permissions = await permissionService.GetEffectivePermissionsAsync(userId);
        if (!permissions.Contains(requirement.Permission))
        {
            logger.LogWarning("User {UserId} lacks {Permission}", userId, requirement.Permission);
            return;
        }

        if (Permissions.RequiresTwoFactor(requirement.Permission)
            && context.User.FindFirst(TokenService.AuthenticationMethodClaim)?.Value != TokenService.MultiFactorMethod)
        {
            logger.LogWarning("User {UserId} used {Permission} on a session without 2FA", userId, requirement.Permission);
            context.Fail(new AuthorizationFailureReason(this, "Auth.TwoFactorRequiredForAction"));
            return;
        }

        context.Succeed(requirement);
    }
}
