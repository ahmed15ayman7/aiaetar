namespace Aiaetar.Services.Helper;

public class PaginatedResultDto<T>(IReadOnlyList<T> items, int pageIndex, int pageSize, int totalItems)
{
    public IReadOnlyList<T> Items { get; } = items;
    public int PageIndex { get; } = pageIndex;
    public int PageSize { get; } = pageSize;
    public int TotalItems { get; } = totalItems;

    // Derived here, once, so it can never disagree with TotalItems and PageSize.
    public int TotalPages { get; } = pageSize > 0 ? (totalItems + pageSize - 1) / pageSize : 0;
}
