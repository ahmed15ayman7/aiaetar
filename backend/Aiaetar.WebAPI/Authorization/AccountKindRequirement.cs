using Microsoft.AspNetCore.Authorization;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Services.PortalService;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Authorization;

// A facility account with one of these roles; none listed means the institute's own staff.
public sealed class AccountKindRequirement(FacilityRole[] roles) : IAuthorizationRequirement
{
    public FacilityRole[] Roles { get; } = roles;
}

// Reads the account on every request, so a stopped account, a changed role or a retired facility counts at once.
public class AccountKindHandler(IPortalAccess portal, ILogger<AccountKindHandler> logger) : AuthorizationHandler<AccountKindRequirement>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, AccountKindRequirement requirement)
    {
        if (context.User.GetUserIdOrNull() is not { } userId)
            return;

        if (requirement.Roles.Length == 0)
        {
            if (!await portal.IsFacilityAccountAsync(userId))
                context.Succeed(requirement);
            return;
        }

        if (await portal.FindAsync(userId) is not { } member || !requirement.Roles.Contains(member.Role))
        {
            logger.LogWarning("User {UserId} may not use this part of the facility portal", userId);
            return;
        }

        // The controller works for exactly the member that was checked.
        if (context.Resource is HttpContext http)
            http.Items[typeof(PortalMember)] = member;
        context.Succeed(requirement);
    }
}
