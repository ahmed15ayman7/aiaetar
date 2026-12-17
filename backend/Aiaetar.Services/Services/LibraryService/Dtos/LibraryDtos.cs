using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.LibraryService.Dtos;

// One document in the library grid. The document itself is a stored file; the id here is what the reader opens.
public class LibraryItemDto
{
    public Guid Id { get; set; }
    public required string Title { get; set; }
    public string? TitleAr { get; set; }
    public required string Kind { get; set; }
    public string? Summary { get; set; }
    public Guid FileId { get; set; }
    public int? PageCount { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class LibraryQueryDto
{
    public LibraryKind? Kind { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public class UpdateLibraryItemDto
{
    public string Title { get; set; } = string.Empty;
    public string? TitleAr { get; set; }
    public LibraryKind Kind { get; set; }
    public string? Summary { get; set; }
    public int? PageCount { get; set; }
}
