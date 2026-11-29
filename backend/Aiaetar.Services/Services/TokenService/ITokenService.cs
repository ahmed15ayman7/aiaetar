using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.TokenService;

public interface ITokenService
{
    (string Token, DateTime ExpiresAt) CreateAccessToken(User user, Guid sessionId, AuthenticationLevel level);

    // A 64-byte random refresh token and the SHA-256 hash that is stored instead of it.
    (string Token, string Hash) CreateRefreshToken();

    string Hash(string value);
}
