using Microsoft.EntityFrameworkCore;

namespace Aiaetar.Repository.Specifications;

public static class SpecificationEvaluator<TEntity> where TEntity : class
{
    public static IQueryable<TEntity> GetQuery(IQueryable<TEntity> inputQuery, ISpecification<TEntity> spec)
    {
        var query = inputQuery;

        if (spec.Criteria is not null)
            query = query.Where(spec.Criteria);

        if (spec.OrderBy is not null)
            query = query.OrderBy(spec.OrderBy);
        else if (spec.OrderByDescending is not null)
            query = query.OrderByDescending(spec.OrderByDescending);

        if (spec.IsPagingEnabled)
            query = query.Skip(spec.Skip).Take(spec.Take);

        query = spec.Includes.Aggregate(query, (current, include) => current.Include(include));
        query = spec.IncludeStrings.Aggregate(query, (current, include) => current.Include(include));

        if (spec.AsSplitQuery)
            query = query.AsSplitQuery();

        return query;
    }

    // Filter only: a count must ignore paging, ordering and includes, or a paged list reports the page size as its total.
    public static IQueryable<TEntity> GetCountQuery(IQueryable<TEntity> inputQuery, ISpecification<TEntity> spec) =>
        spec.Criteria is null ? inputQuery : inputQuery.Where(spec.Criteria);
}
