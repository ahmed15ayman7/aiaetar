namespace Aiaetar.Services.Helper;

public class PaginatedResultDto<T>(IReadOnlyList<T> items, int pageIndex, int pageSize, int totalItems, int totalPages)
{
    public IReadOnlyList<T> Items { get; } = items;
    public int PageIndex { get; } = pageIndex;
    public int PageSize { get; } = pageSize;
    public int TotalItems { get; } = totalItems;
    public int TotalPages { get; } = totalPages;
}
