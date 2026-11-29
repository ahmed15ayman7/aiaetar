using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.TokenService;

// Stateless and holds no per-request data: safe as a Singleton (CLAUDE.md lifetime table).
public class TokenService(IOptions<JwtSettings> jwtOptions, TimeProvider timeProvider) : ITokenService
{
    public const string SessionClaim = "sid";
    public const string AuthenticationMethodClaim = "amr";
    public const string MultiFactorMethod = "mfa";
    public const string PasswordMethod = "pwd";

    private readonly JwtSettings _jwt = jwtOptions.Value;

    public (string Token, DateTime ExpiresAt) CreateAccessToken(User user, Guid sessionId, AuthenticationLevel level)
    {
        var now = timeProvider.GetUtcNow().UtcDateTime;
        var expiresAt = now.AddMinutes(_jwt.AccessTokenMinutes);

        Claim[] claims =
        [
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
            new(JwtRegisteredClaimNames.Name, user.FullName),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new(SessionClaim, sessionId.ToString()),
            new(AuthenticationMethodClaim, level == AuthenticationLevel.MultiFactor ? MultiFactorMethod : PasswordMethod),
        ];

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.Key)), SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(_jwt.Issuer, _jwt.Audience, claims, now, expiresAt, credentials);
        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }

    public (string Token, string Hash) CreateRefreshToken()
    {
        var token = Base64UrlEncoder.Encode(RandomNumberGenerator.GetBytes(64));
        return (token, Hash(token));
    }

    public string Hash(string value) => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
}
