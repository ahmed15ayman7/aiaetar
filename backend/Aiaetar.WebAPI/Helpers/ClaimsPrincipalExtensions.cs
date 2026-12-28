using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

using Aiaetar.Services.Services.PortalService;
using Aiaetar.Services.Services.TokenService;

namespace Aiaetar.WebAPI.Helpers;

// The caller's identity always comes from the validated JWT, never from a request field (feature prompt Rule 12).
public static class ClaimsPrincipalExtensions
{
    public static Guid? GetUserIdOrNull(this ClaimsPrincipal user) =>
        Guid.TryParse(user.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var id) ? id : null;

    public static Guid GetUserId(this ClaimsPrincipal user) =>
        user.GetUserIdOrNull() ?? throw new InvalidOperationException("Authenticated request without a valid sub claim.");

    // The facility account AccountKindHandler checked for this request.
    public static PortalMember PortalMember(this HttpContext context) =>
        context.Items[typeof(PortalMember)] as PortalMember ?? throw new InvalidOperationException("A portal action without a portal policy.");

    public static Guid GetSessionId(this ClaimsPrincipal user) =>
        Guid.TryParse(user.FindFirst(TokenService.SessionClaim)?.Value, out var id)
            ? id
            : throw new InvalidOperationException("Authenticated request without a valid sid claim.");
}
