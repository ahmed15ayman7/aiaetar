namespace Aiaetar.Repository.Specifications.Paginated;

public class PaginationSpecification
{
    // Scope: 25 rows by default, with 50 or 100 on offer.
    public const int MaxPageSize = 100;
    private int _pageSize = 25;

    public int PageIndex { get; set; } = 1;

    public int PageSize
    {
        get => _pageSize;
        set => _pageSize = value > MaxPageSize ? MaxPageSize : value;
    }
}
