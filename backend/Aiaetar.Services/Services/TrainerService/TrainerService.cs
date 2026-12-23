using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.TrainerSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.TrainerService.Dtos;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.TrainerService;

// The trainers page: the institute's own copy about the people who teach, kept in the system so a change is a
// dashboard edit rather than a deploy. Nothing here identifies a person: no ID number, no phone.
public class TrainerService(
    IUnitOfWork unitOfWork,
    IFileService fileService,
    IOptions<UrlSettings> urls,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<TrainerService> logger) : ITrainerService
{
    public async Task<ServiceResult<PaginatedResultDto<TrainerProfileDto>>> GetAllAsync(TrainerQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var repo = unitOfWork.Repository<TrainerProfile, Guid>();
        var rows = await repo.ListAllWithSpecAsync(new TrainerProfileWithSpecs(query.IsPublished, paging));
        var total = await repo.CountWithSpecAsync(new TrainerProfileWithSpecs(query.IsPublished));

        return ServiceResult<PaginatedResultDto<TrainerProfileDto>>.Ok(new PaginatedResultDto<TrainerProfileDto>(
            rows.Select(ToDto).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<TrainerProfileDto>> CreateAsync(Guid callerId, SaveTrainerProfileDto dto)
    {
        var now = timeProvider.GetUtcNow().UtcDateTime;
        var profile = new TrainerProfile
        {
            FullName = dto.FullName.Trim(),
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        Apply(profile, dto, callerId, now);

        await unitOfWork.Repository<TrainerProfile, Guid>().AddAsync(profile);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Trainer profile {TrainerId} created by {CallerId}", profile.Id, callerId);
        return ServiceResult<TrainerProfileDto>.Created(ToDto(profile), localizer["Trainers.Created", profile.FullName]);
    }

    public async Task<ServiceResult<TrainerProfileDto>> UpdateAsync(Guid callerId, Guid id, SaveTrainerProfileDto dto)
    {
        var repo = unitOfWork.Repository<TrainerProfile, Guid>();
        if (await repo.GetByIdAsync(id) is not { } profile)
            return ServiceResult<TrainerProfileDto>.NotFound(localizer["Trainers.NotFound"], "Trainers.NotFound");

        profile.FullName = dto.FullName.Trim();
        Apply(profile, dto, callerId, timeProvider.GetUtcNow().UtcDateTime);
        repo.Update(profile);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Trainer profile {TrainerId} edited by {CallerId}", id, callerId);
        return ServiceResult<TrainerProfileDto>.Ok(ToDto(profile), localizer["Records.Updated"]);
    }

    public async Task<ServiceResult<TrainerProfileDto>> SetPublishedAsync(Guid callerId, Guid id, bool isPublished)
    {
        var repo = unitOfWork.Repository<TrainerProfile, Guid>();
        if (await repo.GetByIdAsync(id) is not { } profile)
            return ServiceResult<TrainerProfileDto>.NotFound(localizer["Trainers.NotFound"], "Trainers.NotFound");

        profile.IsPublished = isPublished;
        profile.UpdatedById = callerId;
        profile.UpdatedAt = timeProvider.GetUtcNow().UtcDateTime;
        repo.Update(profile);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Trainer profile {TrainerId} {State} by {CallerId}", id, isPublished ? "published" : "unpublished", callerId);
        return ServiceResult<TrainerProfileDto>.Ok(ToDto(profile), localizer["Records.Updated"]);
    }

    public async Task<ServiceResult> DeleteAsync(Guid id) =>
        await unitOfWork.DeleteAsync(await unitOfWork.Repository<TrainerProfile, Guid>().GetByIdAsync(id), "Trainers.NotFound", localizer);

    public async Task<ServiceResult<TrainerProfileDto>> UploadPhotoAsync(Guid callerId, Guid id, Stream content, string? originalName)
    {
        var repo = unitOfWork.Repository<TrainerProfile, Guid>();
        if (await repo.GetByIdAsync(id) is not { } profile)
            return ServiceResult<TrainerProfileDto>.NotFound(localizer["Trainers.NotFound"], "Trainers.NotFound");

        var staged = await fileService.StageUploadAsync(FileBucket.Trainers, content, originalName, callerId);
        if (!staged.Success)
            return staged.AsFailure<TrainerProfileDto>();

        profile.PhotoFileId = staged.Data!.Id;
        profile.UpdatedById = callerId;
        profile.UpdatedAt = timeProvider.GetUtcNow().UtcDateTime;
        repo.Update(profile);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Trainer profile {TrainerId} photo replaced by {CallerId}", id, callerId);
        return ServiceResult<TrainerProfileDto>.Ok(ToDto(profile), localizer["Records.Updated"]);
    }

    public async Task<ServiceResult<TrainerProfileDto>> RemovePhotoAsync(Guid callerId, Guid id)
    {
        var repo = unitOfWork.Repository<TrainerProfile, Guid>();
        if (await repo.GetByIdAsync(id) is not { } profile)
            return ServiceResult<TrainerProfileDto>.NotFound(localizer["Trainers.NotFound"], "Trainers.NotFound");

        // The file row stays: it may already be printed or cached somewhere, and it is no longer reachable once no
        // published profile points at it.
        profile.PhotoFileId = null;
        profile.UpdatedById = callerId;
        profile.UpdatedAt = timeProvider.GetUtcNow().UtcDateTime;
        repo.Update(profile);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Trainer profile {TrainerId} photo removed by {CallerId}", id, callerId);
        return ServiceResult<TrainerProfileDto>.Ok(ToDto(profile), localizer["Records.Updated"]);
    }

    public async Task<ServiceResult<FileDownload>> OpenPhotoAsync(Guid callerId, Guid id) =>
        await unitOfWork.Repository<TrainerProfile, Guid>().GetByIdAsync(id) is { PhotoFileId: { } fileId }
            ? await fileService.OpenAsync(callerId, fileId)
            : ServiceResult<FileDownload>.NotFound(localizer["Files.NotFound"], "Files.NotFound");

    public async Task<ServiceResult<IReadOnlyList<PublicTrainerDto>>> GetPublishedAsync()
    {
        var rows = await unitOfWork.Repository<TrainerProfile, Guid>()
            .ListAllWithSpecAsync(new TrainerProfileWithSpecs());

        return ServiceResult<IReadOnlyList<PublicTrainerDto>>.Ok(rows
            .Select(x => new PublicTrainerDto
            {
                Id = x.Id,
                FullName = x.FullName,
                FullNameAr = x.FullNameAr,
                Title = x.Title,
                TitleAr = x.TitleAr,
                Bio = x.Bio,
                BioAr = x.BioAr,
                PhotoUrl = x.PhotoFileId is null ? null : $"{urls.Value.Api.TrimEnd('/')}/api/v1/public/trainers/{x.Id}/photo",
            })
            .ToList());
    }

    // The public photo: a published profile's own picture, and only if the file really is in the Trainers bucket.
    // A draft's photo is not public, and an id that names a file from another bucket is refused.
    public async Task<FileDownload?> OpenPublicPhotoAsync(Guid trainerId)
    {
        if (await unitOfWork.Repository<TrainerProfile, Guid>().GetByIdAsync(trainerId) is not { IsPublished: true, PhotoFileId: { } fileId }
            || await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(fileId) is not { Bucket: FileBucket.Trainers })
        {
            logger.LogWarning("Refused a public read of the photo of trainer {TrainerId}", trainerId);
            return null;
        }
        return await fileService.OpenTrustedAsync(fileId);
    }

    private static void Apply(TrainerProfile profile, SaveTrainerProfileDto dto, Guid callerId, DateTime now)
    {
        profile.FullNameAr = Clean(dto.FullNameAr);
        profile.Title = Clean(dto.Title);
        profile.TitleAr = Clean(dto.TitleAr);
        profile.Bio = Clean(dto.Bio);
        profile.BioAr = Clean(dto.BioAr);
        profile.DisplayOrder = dto.DisplayOrder;
        profile.IsPublished = dto.IsPublished;
        profile.UpdatedById = callerId;
        profile.UpdatedAt = now;
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static TrainerProfileDto ToDto(TrainerProfile x) => new()
    {
        Id = x.Id,
        FullName = x.FullName,
        FullNameAr = x.FullNameAr,
        Title = x.Title,
        TitleAr = x.TitleAr,
        Bio = x.Bio,
        BioAr = x.BioAr,
        PhotoFileId = x.PhotoFileId,
        PhotoUrl = x.PhotoFileId is null ? null : $"/trainers/{x.Id}/photo",
        DisplayOrder = x.DisplayOrder,
        IsPublished = x.IsPublished,
        UpdatedAt = x.UpdatedAt,
    };
}
