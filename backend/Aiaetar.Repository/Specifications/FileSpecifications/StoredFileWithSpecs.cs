using Aiaetar.Data.Entities;

namespace Aiaetar.Repository.Specifications.FileSpecifications;

public class StoredFileWithSpecs : BaseSpecification<StoredFile>
{
    private StoredFileWithSpecs(System.Linq.Expressions.Expression<Func<StoredFile, bool>> criteria) : base(criteria)
    {
    }

    public static StoredFileWithSpecs ByIds(IReadOnlyCollection<Guid> ids) => new(x => ids.Contains(x.Id));
}
