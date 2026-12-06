namespace Aiaetar.Repository.Specifications.Paginated;

public class PaginationSpecification
{
    // Scope: 25 rows by default, with 50 or 100 on offer.
    public const int MaxPageSize = 100;
    private int _pageSize = 25;

    private int _pageIndex = 1;

    // Clamped at both ends. A page index of 0 used to reach the query as a negative Skip and a page size of 0 as a
    // Take of 0, which the database refuses: a 500 for any signed-in caller of any list endpoint. One clamp here
    // fixes every list at once.
    public int PageIndex
    {
        get => _pageIndex;
        set => _pageIndex = value < 1 ? 1 : value;
    }

    public int PageSize
    {
        get => _pageSize;
        set => _pageSize = value < 1 ? 1 : value > MaxPageSize ? MaxPageSize : value;
    }
}
