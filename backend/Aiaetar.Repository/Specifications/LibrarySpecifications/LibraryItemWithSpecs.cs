using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.LibrarySpecifications;

// The library is the institute's own reference shelf, read under quality.view.
public class LibraryItemWithSpecs : BaseSpecification<LibraryItem>
{
    public LibraryItemWithSpecs(LibraryKind? kind, PaginationSpecification paging)
        : base(x => kind == null || x.Kind == kind)
    {
        ApplyOrderByDescending(x => x.UpdatedAt);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    // For counting with the same filter (no paging).
    public LibraryItemWithSpecs(LibraryKind? kind)
        : base(x => kind == null || x.Kind == kind)
    {
    }
}
