using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.TrainerService.Dtos;

namespace Aiaetar.Services.Services.TrainerService;

public interface ITrainerService
{
    Task<ServiceResult<PaginatedResultDto<TrainerProfileDto>>> GetAllAsync(TrainerQueryDto query);
    Task<ServiceResult<TrainerProfileDto>> CreateAsync(Guid callerId, SaveTrainerProfileDto dto);
    Task<ServiceResult<TrainerProfileDto>> UpdateAsync(Guid callerId, Guid id, SaveTrainerProfileDto dto);
    Task<ServiceResult<TrainerProfileDto>> SetPublishedAsync(Guid callerId, Guid id, bool isPublished);
    Task<ServiceResult> DeleteAsync(Guid id);

    // The photo: uploaded into the Trainers bucket, replaced, or taken down.
    Task<ServiceResult<TrainerProfileDto>> UploadPhotoAsync(Guid callerId, Guid id, Stream content, string? originalName);
    Task<ServiceResult<TrainerProfileDto>> RemovePhotoAsync(Guid callerId, Guid id);
    Task<ServiceResult<FileDownload>> OpenPhotoAsync(Guid callerId, Guid id);

    // What the public page reads.
    Task<ServiceResult<IReadOnlyList<PublicTrainerDto>>> GetPublishedAsync();
    Task<FileDownload?> OpenPublicPhotoAsync(Guid fileId);
}
