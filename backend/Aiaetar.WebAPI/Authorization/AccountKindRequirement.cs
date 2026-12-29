using Microsoft.AspNetCore.Authorization;

using Aiaetar.Services.Authorization;
using Aiaetar.Services.Services.PortalService;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Authorization;

// A facility account the rule lets in; a rule with no role means the institute's own staff.
public sealed class AccountKindRequirement(PortalRule rule) : IAuthorizationRequirement
{
    public PortalRule Rule { get; } = rule;
}

// Reads the account on every request, so a stopped account, a changed role or a retired facility counts at once.
public class AccountKindHandler(IPortalAccess portal, ILogger<AccountKindHandler> logger) : AuthorizationHandler<AccountKindRequirement>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, AccountKindRequirement requirement)
    {
        if (context.User.GetUserIdOrNull() is not { } userId)
            return;

        if (requirement.Rule.Roles.Length == 0)
        {
            if (!await portal.IsFacilityAccountAsync(userId))
                context.Succeed(requirement);
            return;
        }

        // An endpoint can carry two policies: the account is read once per request.
        var http = context.Resource as HttpContext;
        var member = http?.Items[typeof(PortalMember)] as PortalMember ?? await portal.FindAsync(userId);
        var (roles, sections) = requirement.Rule;
        if (member is null || !roles.Contains(member.Role) || (sections.Length > 0 && !sections.Any(member.Can)))
        {
            logger.LogWarning("User {UserId} may not use this part of the facility portal", userId);
            return;
        }

        // The controller works for exactly the member that was checked.
        if (http is not null)
            http.Items[typeof(PortalMember)] = member;
        context.Succeed(requirement);
    }
}
