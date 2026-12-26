using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.RegistrationService.Dtos;

namespace Aiaetar.Services.Services.RegistrationService;

public interface IRegistrationService
{
    // The website: a program's page, and a visitor's request to join.
    Task<ServiceResult<PublicRegistrationPageDto>> GetPublicPageAsync(string slug);
    Task<ServiceResult> SubmitAsync(string slug, CreateRegistrationDto dto);

    // The page's settings, one page per program. Saving creates it the first time.
    Task<ServiceResult<IReadOnlyList<RegistrationPageProfileDto>>> GetPagesAsync();
    Task<ServiceResult<RegistrationPageDetailsDto>> GetPageAsync(Guid programId);
    Task<ServiceResult<RegistrationPageDetailsDto>> SavePageAsync(Guid programId, UpdateRegistrationPageDto dto);

    // The requests.
    Task<ServiceResult<PaginatedResultDto<RegistrationProfileDto>>> GetAsync(Guid programId, RegistrationQueryDto query);
    Task<ServiceResult<RegistrationDetailsDto>> GetAsync(Guid id);
    Task<ServiceResult<RegistrationDetailsDto>> SetStatusAsync(Guid id, UpdateRegistrationStatusDto dto);

    // One program's requests as Excel, one column per question. Asks for a fresh 2FA code and lands in the audit log.
    Task<ServiceResult<FileDownload>> ExportAsync(Guid callerId, Guid programId, ExportRegistrationsDto dto);
}
