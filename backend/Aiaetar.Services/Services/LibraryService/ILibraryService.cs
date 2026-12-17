using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.LibraryService.Dtos;

namespace Aiaetar.Services.Services.LibraryService;

public interface ILibraryService
{
    Task<ServiceResult<PaginatedResultDto<LibraryItemDto>>> GetAllAsync(LibraryQueryDto query);
    Task<ServiceResult<LibraryItemDto>> AddAsync(Guid callerId, string title, string? titleAr, Data.Enums.LibraryKind kind, string? summary, int? pageCount, Stream content, string? originalName);
    Task<ServiceResult<LibraryItemDto>> GetAsync(Guid id);
    Task<ServiceResult<LibraryItemDto>> UpdateAsync(Guid callerId, Guid id, UpdateLibraryItemDto dto);
    Task<ServiceResult> DeleteAsync(Guid id);
}
