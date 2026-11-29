using System.Collections.Concurrent;

using Microsoft.EntityFrameworkCore.Storage;

using Aiaetar.Data.Contexts;
using Aiaetar.Repository.Interfaces;

namespace Aiaetar.Repository.Repositories;

public class UnitOfWork(AiaetarDbContext context) : IUnitOfWork
{
    private readonly ConcurrentDictionary<Type, object> _repositories = new();
    private IDbContextTransaction? _transaction;

    public IGenericRepository<TEntity, TKey> Repository<TEntity, TKey>() where TEntity : class =>
        (IGenericRepository<TEntity, TKey>)_repositories.GetOrAdd(
            typeof(TEntity),
            _ => new GenericRepository<TEntity, TKey>(context));

    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) =>
        context.SaveChangesAsync(cancellationToken);

    public async Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        _transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        return _transaction;
    }

    public async Task CommitAsync(CancellationToken cancellationToken = default)
    {
        if (_transaction is null)
            throw new InvalidOperationException("CommitAsync was called without an open transaction.");

        try
        {
            await _transaction.CommitAsync(cancellationToken);
        }
        catch
        {
            await _transaction.RollbackAsync(cancellationToken);
            throw;
        }
        finally
        {
            await _transaction.DisposeAsync();
            _transaction = null;
        }
    }

    public async Task RollbackAsync(CancellationToken cancellationToken = default)
    {
        if (_transaction is null)
            return;

        await _transaction.RollbackAsync(cancellationToken);
        await _transaction.DisposeAsync();
        _transaction = null;
    }

    public async ValueTask DisposeAsync()
    {
        if (_transaction is not null)
            await _transaction.DisposeAsync();
        GC.SuppressFinalize(this);
    }
}
