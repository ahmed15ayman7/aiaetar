using System.Security.Claims;
using System.Text.Encodings.Web;

using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

using Aiaetar.Services.Services.IntegrationService;

namespace Aiaetar.WebAPI.Authentication;

// The partner scheme: a bearer key instead of a JWT. It answers who is calling and what the key may do; the scope
// policies on each endpoint decide the rest. A key never carries a staff permission, so it cannot reach an admin
// endpoint, and an admin token cannot reach a partner endpoint.
public class ApiKeyAuthenticationHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    IApiKeyAuthenticator authenticator)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string ClientClaim = "client";
    public const string KeyClaim = "key";
    public const string ScopeClaim = "scope";

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var header = Request.Headers.Authorization.ToString();
        if (!header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)) return AuthenticateResult.NoResult();

        var identity = await authenticator.AuthenticateAsync(header["Bearer ".Length..].Trim());
        if (identity is null) return AuthenticateResult.Fail("The key is not valid.");

        var claims = new List<Claim>
        {
            new(ClientClaim, identity.ApiClientId.ToString()),
            new(KeyClaim, identity.KeyId.ToString()),
            new("name", identity.ClientName),
        };
        claims.AddRange(identity.Scopes.Select(scope => new Claim(ScopeClaim, scope)));

        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, Scheme.Name));
        return AuthenticateResult.Success(new AuthenticationTicket(principal, Scheme.Name));
    }
}
