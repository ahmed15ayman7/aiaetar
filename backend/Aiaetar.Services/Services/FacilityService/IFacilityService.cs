using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FacilityService.Dtos;

namespace Aiaetar.Services.Services.FacilityService;

public interface IFacilityService
{
    Task<ServiceResult<PaginatedResultDto<FacilityProfileDto>>> GetAllAsync(FacilityQueryDto query);
    Task<ServiceResult<FacilityDetailsDto>> GetDetailsAsync(Guid id);
    Task<ServiceResult<IReadOnlyList<HoldingDto>>> ListHoldingsAsync();
    Task<ServiceResult<HoldingDto>> CreateHoldingAsync(CreateHoldingDto dto);
    Task<ServiceResult<FacilityDetailsDto>> CreateAsync(Guid callerId, CreateFacilityDto dto);
    Task<ServiceResult<FacilityDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdateFacilityDto dto);
    // The logos a facility's reports carry: its own, and its holding's for every facility under it.
    Task<ServiceResult<FacilityDetailsDto>> UploadLogoAsync(Guid callerId, Guid id, Stream content, string? originalName);
    Task<ServiceResult<HoldingDto>> UploadHoldingLogoAsync(Guid callerId, Guid id, Stream content, string? originalName);
    Task<ServiceResult<FacilityDetailsDto>> DeactivateAsync(Guid callerId, Guid id);
    Task<ServiceResult> DeleteAsync(Guid id);
}
