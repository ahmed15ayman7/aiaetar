using System.Linq.Expressions;

namespace Aiaetar.Repository.Specifications;

public interface ISpecification<TEntity>
{
    Expression<Func<TEntity, bool>>? Criteria { get; }
    List<Expression<Func<TEntity, object>>> Includes { get; }
    List<string> IncludeStrings { get; }
    Expression<Func<TEntity, object>>? OrderBy { get; }
    Expression<Func<TEntity, object>>? OrderByDescending { get; }

    // A second sort key, applied ascending after OrderBy / OrderByDescending.
    Expression<Func<TEntity, object>>? ThenBy { get; }
    int Skip { get; }
    int Take { get; }
    bool IsPagingEnabled { get; }
    bool AsSplitQuery { get; }

    // Reads records in the recycle bin too (the soft-delete query filter is skipped).
    bool IgnoreQueryFilters { get; }
}
