using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.TeamSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.TeamService.Dtos;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.TeamService;

// The about page's leadership block: the institute's management and its expert faculty, kept in the system so a change
// is a dashboard edit rather than a deploy. Nothing here identifies a person: no ID number, no contact details.
public class TeamService(
    IUnitOfWork unitOfWork,
    IFileService fileService,
    IOptions<UrlSettings> urls,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<TeamService> logger) : ITeamService
{
    public async Task<ServiceResult<PaginatedResultDto<TeamMemberDto>>> GetAllAsync(TeamQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var repo = unitOfWork.Repository<TeamMemberProfile, Guid>();
        var rows = await repo.ListAllWithSpecAsync(new TeamMemberProfileWithSpecs(query.IsPublished, paging));
        var total = await repo.CountWithSpecAsync(new TeamMemberProfileWithSpecs(query.IsPublished));

        return ServiceResult<PaginatedResultDto<TeamMemberDto>>.Ok(new PaginatedResultDto<TeamMemberDto>(
            rows.Select(ToDto).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<TeamMemberDto>> CreateAsync(Guid callerId, SaveTeamMemberDto dto)
    {
        var now = timeProvider.GetUtcNow().UtcDateTime;
        var member = new TeamMemberProfile
        {
            FullName = dto.FullName.Trim(),
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        Apply(member, dto, callerId, now);

        await unitOfWork.Repository<TeamMemberProfile, Guid>().AddAsync(member);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Team entry {MemberId} created by {CallerId}", member.Id, callerId);
        return ServiceResult<TeamMemberDto>.Created(ToDto(member), localizer["Team.Created", member.FullName]);
    }

    public async Task<ServiceResult<TeamMemberDto>> UpdateAsync(Guid callerId, Guid id, SaveTeamMemberDto dto)
    {
        var repo = unitOfWork.Repository<TeamMemberProfile, Guid>();
        if (await repo.GetByIdAsync(id) is not { } member)
            return ServiceResult<TeamMemberDto>.NotFound(localizer["Team.NotFound"], "Team.NotFound");

        member.FullName = dto.FullName.Trim();
        Apply(member, dto, callerId, timeProvider.GetUtcNow().UtcDateTime);
        repo.Update(member);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Team entry {MemberId} edited by {CallerId}", id, callerId);
        return ServiceResult<TeamMemberDto>.Ok(ToDto(member), localizer["Records.Updated"]);
    }

    public async Task<ServiceResult<TeamMemberDto>> SetPublishedAsync(Guid callerId, Guid id, bool isPublished)
    {
        var repo = unitOfWork.Repository<TeamMemberProfile, Guid>();
        if (await repo.GetByIdAsync(id) is not { } member)
            return ServiceResult<TeamMemberDto>.NotFound(localizer["Team.NotFound"], "Team.NotFound");

        member.IsPublished = isPublished;
        member.UpdatedById = callerId;
        member.UpdatedAt = timeProvider.GetUtcNow().UtcDateTime;
        repo.Update(member);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Team entry {MemberId} {State} by {CallerId}", id, isPublished ? "published" : "unpublished", callerId);
        return ServiceResult<TeamMemberDto>.Ok(ToDto(member), localizer["Records.Updated"]);
    }

    public async Task<ServiceResult> DeleteAsync(Guid id) =>
        await unitOfWork.DeleteAsync(await unitOfWork.Repository<TeamMemberProfile, Guid>().GetByIdAsync(id), "Team.NotFound", localizer);

    public async Task<ServiceResult<TeamMemberDto>> UploadPhotoAsync(Guid callerId, Guid id, Stream content, string? originalName)
    {
        var repo = unitOfWork.Repository<TeamMemberProfile, Guid>();
        if (await repo.GetByIdAsync(id) is not { } member)
            return ServiceResult<TeamMemberDto>.NotFound(localizer["Team.NotFound"], "Team.NotFound");

        var staged = await fileService.StageUploadAsync(FileBucket.Team, content, originalName, callerId);
        if (!staged.Success)
            return staged.AsFailure<TeamMemberDto>();

        member.PhotoFileId = staged.Data!.Id;
        member.UpdatedById = callerId;
        member.UpdatedAt = timeProvider.GetUtcNow().UtcDateTime;
        repo.Update(member);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Team entry {MemberId} photo replaced by {CallerId}", id, callerId);
        return ServiceResult<TeamMemberDto>.Ok(ToDto(member), localizer["Records.Updated"]);
    }

    public async Task<ServiceResult<TeamMemberDto>> RemovePhotoAsync(Guid callerId, Guid id)
    {
        var repo = unitOfWork.Repository<TeamMemberProfile, Guid>();
        if (await repo.GetByIdAsync(id) is not { } member)
            return ServiceResult<TeamMemberDto>.NotFound(localizer["Team.NotFound"], "Team.NotFound");

        member.PhotoFileId = null;
        member.UpdatedById = callerId;
        member.UpdatedAt = timeProvider.GetUtcNow().UtcDateTime;
        repo.Update(member);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Team entry {MemberId} photo removed by {CallerId}", id, callerId);
        return ServiceResult<TeamMemberDto>.Ok(ToDto(member), localizer["Records.Updated"]);
    }

    public async Task<ServiceResult<FileDownload>> OpenPhotoAsync(Guid callerId, Guid id) =>
        await unitOfWork.Repository<TeamMemberProfile, Guid>().GetByIdAsync(id) is { PhotoFileId: { } fileId }
            ? await fileService.OpenAsync(callerId, fileId)
            : ServiceResult<FileDownload>.NotFound(localizer["Files.NotFound"], "Files.NotFound");

    public async Task<ServiceResult<IReadOnlyList<PublicTeamMemberDto>>> GetPublishedAsync()
    {
        var rows = await unitOfWork.Repository<TeamMemberProfile, Guid>()
            .ListAllWithSpecAsync(new TeamMemberProfileWithSpecs());

        return ServiceResult<IReadOnlyList<PublicTeamMemberDto>>.Ok(rows
            .Select(x => new PublicTeamMemberDto
            {
                Id = x.Id,
                FullName = x.FullName,
                FullNameAr = x.FullNameAr,
                Title = x.Title,
                TitleAr = x.TitleAr,
                Bio = x.Bio,
                BioAr = x.BioAr,
                PhotoUrl = x.PhotoFileId is null ? null : $"{urls.Value.Api.TrimEnd('/')}/api/v1/public/team/{x.Id}/photo",
            })
            .ToList());
    }

    // The public photo: a published entry's own picture, and only if the file really is in the Team bucket.
    public async Task<FileDownload?> OpenPublicPhotoAsync(Guid id)
    {
        if (await unitOfWork.Repository<TeamMemberProfile, Guid>().GetByIdAsync(id) is not { IsPublished: true, PhotoFileId: { } fileId }
            || await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(fileId) is not { Bucket: FileBucket.Team })
        {
            logger.LogWarning("Refused a public read of the photo of team entry {MemberId}", id);
            return null;
        }
        return await fileService.OpenTrustedAsync(fileId);
    }

    private static void Apply(TeamMemberProfile member, SaveTeamMemberDto dto, Guid callerId, DateTime now)
    {
        member.FullNameAr = Clean(dto.FullNameAr);
        member.Title = Clean(dto.Title);
        member.TitleAr = Clean(dto.TitleAr);
        member.Bio = Clean(dto.Bio);
        member.BioAr = Clean(dto.BioAr);
        member.DisplayOrder = dto.DisplayOrder;
        member.IsPublished = dto.IsPublished;
        member.UpdatedById = callerId;
        member.UpdatedAt = now;
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static TeamMemberDto ToDto(TeamMemberProfile x) => new()
    {
        Id = x.Id,
        FullName = x.FullName,
        FullNameAr = x.FullNameAr,
        Title = x.Title,
        TitleAr = x.TitleAr,
        Bio = x.Bio,
        BioAr = x.BioAr,
        PhotoFileId = x.PhotoFileId,
        PhotoUrl = x.PhotoFileId is null ? null : $"/team/{x.Id}/photo",
        DisplayOrder = x.DisplayOrder,
        IsPublished = x.IsPublished,
        UpdatedAt = x.UpdatedAt,
    };
}
