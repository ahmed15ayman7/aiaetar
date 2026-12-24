using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.TeamService.Dtos;

namespace Aiaetar.Services.Services.TeamService;

public interface ITeamService
{
    Task<ServiceResult<PaginatedResultDto<TeamMemberDto>>> GetAllAsync(TeamQueryDto query);
    Task<ServiceResult<TeamMemberDto>> CreateAsync(Guid callerId, SaveTeamMemberDto dto);
    Task<ServiceResult<TeamMemberDto>> UpdateAsync(Guid callerId, Guid id, SaveTeamMemberDto dto);
    Task<ServiceResult<TeamMemberDto>> SetPublishedAsync(Guid callerId, Guid id, bool isPublished);
    Task<ServiceResult> DeleteAsync(Guid id);

    Task<ServiceResult<TeamMemberDto>> UploadPhotoAsync(Guid callerId, Guid id, Stream content, string? originalName);
    Task<ServiceResult<TeamMemberDto>> RemovePhotoAsync(Guid callerId, Guid id);
    Task<ServiceResult<FileDownload>> OpenPhotoAsync(Guid callerId, Guid id);

    Task<ServiceResult<IReadOnlyList<PublicTeamMemberDto>>> GetPublishedAsync();
    Task<FileDownload?> OpenPublicPhotoAsync(Guid id);
}
