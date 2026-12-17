using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.LibrarySpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.LibraryService.Dtos;

namespace Aiaetar.Services.Services.LibraryService;

// The institute's own guides, policies, forms and reports. The document is uploaded once into the Library bucket and
// the row points at it; the grid and the reader both work from this table, not from a listing of the file store.
public class LibraryService(
    IUnitOfWork unitOfWork,
    IFileService fileService,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<LibraryService> logger) : ILibraryService
{
    public async Task<ServiceResult<PaginatedResultDto<LibraryItemDto>>> GetAllAsync(LibraryQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var repo = unitOfWork.Repository<LibraryItem, Guid>();
        var rows = await repo.ListAllWithSpecAsync(new LibraryItemWithSpecs(query.Kind, paging));
        var total = await repo.CountWithSpecAsync(new LibraryItemWithSpecs(query.Kind));

        return ServiceResult<PaginatedResultDto<LibraryItemDto>>.Ok(new PaginatedResultDto<LibraryItemDto>(
            rows.Select(ToDto).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<LibraryItemDto>> GetAsync(Guid id) =>
        await unitOfWork.Repository<LibraryItem, Guid>().GetByIdAsync(id) is { } item
            ? ServiceResult<LibraryItemDto>.Ok(ToDto(item))
            : ServiceResult<LibraryItemDto>.NotFound(localizer["Library.NotFound"], "Library.NotFound");

    public async Task<ServiceResult<LibraryItemDto>> AddAsync(
        Guid callerId, string title, string? titleAr, LibraryKind kind, string? summary, int? pageCount, Stream content, string? originalName)
    {
        // The bytes go in first; the row and the file commit together in the same SaveChanges.
        var staged = await fileService.StageUploadAsync(FileBucket.Library, content, originalName, callerId);
        if (!staged.Success)
            return staged.AsFailure<LibraryItemDto>();

        var now = timeProvider.GetUtcNow().UtcDateTime;
        var item = new LibraryItem
        {
            Title = title.Trim(),
            TitleAr = string.IsNullOrWhiteSpace(titleAr) ? null : titleAr.Trim(),
            Kind = kind,
            Summary = string.IsNullOrWhiteSpace(summary) ? null : summary.Trim(),
            FileId = staged.Data!.Id,
            PageCount = pageCount,
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        await unitOfWork.Repository<LibraryItem, Guid>().AddAsync(item);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Library item {ItemId} ({Kind}) added by {CallerId} from {FileName}", item.Id, kind, callerId, originalName);
        return ServiceResult<LibraryItemDto>.Created(ToDto(item), localizer["Library.Added", item.Title]);
    }

    // What the grid shows about the item; the file itself is replaced by adding a new item.
    public async Task<ServiceResult<LibraryItemDto>> UpdateAsync(Guid callerId, Guid id, UpdateLibraryItemDto dto)
    {
        var repo = unitOfWork.Repository<LibraryItem, Guid>();
        var item = await repo.GetByIdAsync(id);
        if (item is null)
            return ServiceResult<LibraryItemDto>.NotFound(localizer["Library.NotFound"], "Library.NotFound");

        item.Title = dto.Title.Trim();
        item.TitleAr = string.IsNullOrWhiteSpace(dto.TitleAr) ? null : dto.TitleAr.Trim();
        item.Kind = dto.Kind;
        item.Summary = string.IsNullOrWhiteSpace(dto.Summary) ? null : dto.Summary.Trim();
        item.PageCount = dto.PageCount;
        item.UpdatedAt = timeProvider.GetUtcNow().UtcDateTime;
        repo.Update(item);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Library item {ItemId} edited by {CallerId}", id, callerId);
        return ServiceResult<LibraryItemDto>.Ok(ToDto(item), localizer["Records.Updated"]);
    }

    private static LibraryItemDto ToDto(LibraryItem x) => new()
    {
        Id = x.Id,
        Title = x.Title,
        TitleAr = x.TitleAr,
        Kind = x.Kind.ToString(),
        Summary = x.Summary,
        FileId = x.FileId,
        PageCount = x.PageCount,
        UpdatedAt = x.UpdatedAt,
    };

    public async Task<ServiceResult> DeleteAsync(Guid id) =>
        await unitOfWork.DeleteAsync(await unitOfWork.Repository<LibraryItem, Guid>().GetByIdAsync(id), "Library.NotFound", localizer);
}
