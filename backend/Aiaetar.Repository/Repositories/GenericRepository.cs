using Microsoft.EntityFrameworkCore;

using Aiaetar.Data.Contexts;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications;

namespace Aiaetar.Repository.Repositories;

public class GenericRepository<TEntity, TKey>(AiaetarDbContext context) : IGenericRepository<TEntity, TKey>
    where TEntity : class
{
    private readonly DbSet<TEntity> _set = context.Set<TEntity>();

    public async Task<TEntity?> GetByIdAsync(TKey id) => await _set.FindAsync(id);

    public async Task<TEntity?> GetByIdWithSpecAsync(ISpecification<TEntity> spec) =>
        await ApplySpecification(spec).FirstOrDefaultAsync();

    public async Task<IReadOnlyList<TEntity>> ListAllAsync() => await _set.AsNoTracking().ToListAsync();

    public async Task<IReadOnlyList<TEntity>> ListAllWithSpecAsync(ISpecification<TEntity> spec) =>
        await ApplySpecification(spec).AsNoTracking().ToListAsync();

    public async Task<IReadOnlyList<TEntity>> ListAllWithSpecForUpdateAsync(ISpecification<TEntity> spec) =>
        await ApplySpecification(spec).ToListAsync();

    public async Task<TEntity> AddAsync(TEntity entity)
    {
        await _set.AddAsync(entity);
        return entity;
    }

    public async Task<List<TEntity>> AddRangeAsync(List<TEntity> entities)
    {
        await _set.AddRangeAsync(entities);
        return entities;
    }

    public void Update(TEntity entity) => _set.Update(entity);

    public void Delete(TEntity entity) => _set.Remove(entity);

    public async Task<int> CountAsync() => await _set.CountAsync();

    public async Task<int> CountWithSpecAsync(ISpecification<TEntity> spec) =>
        await SpecificationEvaluator<TEntity>.GetCountQuery(_set, spec).CountAsync();

    public async Task<bool> ExistsAsync(TKey id) => await _set.FindAsync(id) is not null;

    private IQueryable<TEntity> ApplySpecification(ISpecification<TEntity> spec) =>
        SpecificationEvaluator<TEntity>.GetQuery(_set, spec);
}
