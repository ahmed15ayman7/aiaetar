using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Services.ProgramService;

public interface IProgramService
{
    Task<ServiceResult<PaginatedResultDto<ProgramProfileDto>>> GetAllAsync(ProgramQueryDto query);
    Task<ServiceResult<ProgramDetailsDto>> GetDetailsAsync(Guid id);
    Task<ServiceResult<ProgramDetailsDto>> CreateAsync(CreateProgramDto dto);
    Task<ServiceResult<ProgramDetailsDto>> UpdateAsync(Guid id, UpdateProgramDto dto);
    Task<ServiceResult<ProgramDetailsDto>> ReplaceModulesAsync(Guid id, UpdateProgramModulesDto dto);

    // The public site.
    Task<ServiceResult<IReadOnlyList<PublicProgramDto>>> GetPublishedAsync();
    Task<ServiceResult<PublicProgramDto>> GetPublishedByCodeAsync(string code);
    Task<ServiceResult> DeleteAsync(Guid id);
}
