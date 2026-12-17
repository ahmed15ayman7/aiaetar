using Microsoft.EntityFrameworkCore;

namespace Aiaetar.Repository.Specifications;

public static class SpecificationEvaluator<TEntity> where TEntity : class
{
    public static IQueryable<TEntity> GetQuery(IQueryable<TEntity> inputQuery, ISpecification<TEntity> spec)
    {
        var query = spec.IgnoreQueryFilters ? inputQuery.IgnoreQueryFilters() : inputQuery;

        if (spec.Criteria is not null)
            query = query.Where(spec.Criteria);

        IOrderedQueryable<TEntity>? ordered = null;
        if (spec.OrderBy is not null)
            ordered = query.OrderBy(spec.OrderBy);
        else if (spec.OrderByDescending is not null)
            ordered = query.OrderByDescending(spec.OrderByDescending);

        if (ordered is not null)
            query = spec.ThenBy is null ? ordered : ordered.ThenBy(spec.ThenBy);

        if (spec.IsPagingEnabled)
            query = query.Skip(spec.Skip).Take(spec.Take);

        query = spec.Includes.Aggregate(query, (current, include) => current.Include(include));
        query = spec.IncludeStrings.Aggregate(query, (current, include) => current.Include(include));

        if (spec.AsSplitQuery)
            query = query.AsSplitQuery();

        return query;
    }

    // Filter only: a count must ignore paging, ordering and includes, or a paged list reports the page size as its total.
    public static IQueryable<TEntity> GetCountQuery(IQueryable<TEntity> inputQuery, ISpecification<TEntity> spec)
    {
        var query = spec.IgnoreQueryFilters ? inputQuery.IgnoreQueryFilters() : inputQuery;
        return spec.Criteria is null ? query : query.Where(spec.Criteria);
    }
}
