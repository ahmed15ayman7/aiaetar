using System.Linq.Expressions;

using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.RecycleBinSpecifications;

// Records in the recycle bin: only rows with DeletedAt set, read past the soft-delete query filter.
public class DeletedWithSpecs<TEntity> : BaseSpecification<TEntity> where TEntity : class, ISoftDeletable
{
    // The whole bin of one type, newest deletion first, with what its title needs.
    public DeletedWithSpecs(IEnumerable<Expression<Func<TEntity, object>>> includes)
        : base(x => x.DeletedAt != null)
    {
        IncludeDeleted();
        foreach (var include in includes)
            AddInclude(include);
        ApplyOrderByDescending(x => x.DeletedAt!);
    }

    public DeletedWithSpecs(Guid id)
        : base(x => x.Id == id && x.DeletedAt != null) => IncludeDeleted();
}
