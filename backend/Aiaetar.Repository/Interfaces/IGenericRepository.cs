using Aiaetar.Repository.Specifications;

namespace Aiaetar.Repository.Interfaces;

public interface IGenericRepository<TEntity, TKey> where TEntity : class
{
    Task<TEntity?> GetByIdAsync(TKey id);
    Task<TEntity?> GetByIdWithSpecAsync(ISpecification<TEntity> spec);
    Task<IReadOnlyList<TEntity>> ListAllAsync();
    Task<IReadOnlyList<TEntity>> ListAllWithSpecAsync(ISpecification<TEntity> spec);

    // Tracked, for a batch that will be changed and saved (bulk actions): one query instead of one per row.
    Task<IReadOnlyList<TEntity>> ListAllWithSpecForUpdateAsync(ISpecification<TEntity> spec);
    Task<TEntity> AddAsync(TEntity entity);
    Task<List<TEntity>> AddRangeAsync(List<TEntity> entities);
    void Update(TEntity entity);
    void Delete(TEntity entity);
    Task<int> CountAsync();
    Task<int> CountWithSpecAsync(ISpecification<TEntity> spec);
    Task<bool> ExistsAsync(TKey id);
}
