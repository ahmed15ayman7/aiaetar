using System.Linq.Expressions;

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

    // This session, if it is still live: checked on every request, so a revoked session stops at once.
    public static UserSessionWithSpecs Live(Guid id, Guid userId, DateTime now) =>
        new(x => x.Id == id && x.UserId == userId && x.RevokedAt == null && x.ExpiresAt > now);

    // Every session this user ever opened (for "is this their first sign-in at all?").
    public static UserSessionWithSpecs AllOf(Guid userId) => new(x => x.UserId == userId);

    // This user's sessions from one browser/app: none means a new device.
    public static UserSessionWithSpecs FromDevice(Guid userId, string? userAgent) =>
        new(x => x.UserId == userId && x.UserAgent == userAgent);

    private UserSessionWithSpecs(Expression<Func<UserSession, bool>> criteria)
        : base(criteria)
    {
    }
}
