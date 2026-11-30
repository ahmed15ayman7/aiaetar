using Microsoft.EntityFrameworkCore.Storage;

namespace Aiaetar.Repository.Interfaces;

public interface IUnitOfWork : IAsyncDisposable
{
    IGenericRepository<TEntity, TKey> Repository<TEntity, TKey>() where TEntity : class;

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

    // No reentrancy guard: a method already inside a transaction must not open another (see patterns/P3).
    Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default);

    // Commits the open transaction; on failure rolls back and rethrows, never swallows.
    Task CommitAsync(CancellationToken cancellationToken = default);

    Task RollbackAsync(CancellationToken cancellationToken = default);

    // Revokes every live session of a user in one statement (logout everywhere, deactivation, password change).
    // Atomic ExecuteUpdate, so it lives here rather than on the generic repository (Architecture rule 3).
    // Marks a refresh token used only if nobody used it first; false means another request won the race.
    Task<bool> TryConsumeRefreshTokenAsync(Guid tokenId, DateTime now, CancellationToken cancellationToken = default);

    // A paid contract cohort covers everyone in it: marks all its registered enrollments paid in one statement.
    Task<int> ConfirmContractEnrollmentsAsync(Guid cohortId, Guid confirmedById, DateTime now, CancellationToken cancellationToken = default);

    // The next serial for a template in a year, atomically: two approvals at once never get the same number.
    Task<int> NextCertificateSerialAsync(string templateCode, int year, CancellationToken cancellationToken = default);

    Task<int> RevokeUserSessionsAsync(Guid userId, DateTime now, Guid? exceptSessionId = null, CancellationToken cancellationToken = default);
}
