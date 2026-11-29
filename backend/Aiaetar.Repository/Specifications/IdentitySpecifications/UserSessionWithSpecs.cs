using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.IdentitySpecifications;

// Sessions belong to one user: every shape takes the owner id (CLAUDE.md Architecture rule 12).
public class UserSessionWithSpecs : BaseSpecification<UserSession>
{
    // One session of this user, live or not.
    public UserSessionWithSpecs(Guid id, Guid userId)
        : base(x => x.Id == id && x.UserId == userId)
    {
    }

    // This user's live sessions, newest first.
    public UserSessionWithSpecs(Guid userId, DateTime now)
        : base(x => x.UserId == userId && x.RevokedAt == null && x.ExpiresAt > now)
    {
        ApplyOrderByDescending(x => x.LastUsedAt);
    }
}
