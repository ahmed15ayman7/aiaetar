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
}
