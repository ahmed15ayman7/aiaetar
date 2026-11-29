using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.IdentitySpecifications;

public class RefreshTokenWithSpecs : BaseSpecification<RefreshToken>
{
    // Lookup by hash is safe for a 64-byte random token; a unique index backs it.
    public RefreshTokenWithSpecs(string tokenHash)
        : base(x => x.TokenHash == tokenHash)
    {
        AddInclude("Session.User");
    }
}
