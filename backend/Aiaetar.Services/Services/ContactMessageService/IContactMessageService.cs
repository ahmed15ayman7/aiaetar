using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ContactMessageService.Dtos;
using Aiaetar.Services.Services.FileService.Dtos;

namespace Aiaetar.Services.Services.ContactMessageService;

public interface IContactMessageService
{
    // The public form. No account: the sender gets the same answer whether the message was stored or a bot filled it.
    Task<ServiceResult> SubmitAsync(CreateContactMessageDto dto);

    // The staff list, under settings.manage.
    Task<ServiceResult<PaginatedResultDto<ContactMessageProfileDto>>> GetAsync(ContactMessageQueryDto query);
    Task<ServiceResult<ContactMessageDetailsDto>> GetAsync(Guid id);
    Task<ServiceResult<ContactMessageDetailsDto>> MarkHandledAsync(Guid callerId, Guid id);

    // The diploma registrations as Excel, one column per answer. Asks for a fresh 2FA code and lands in the audit log.
    Task<ServiceResult<FileDownload>> ExportRegistrationsAsync(Guid callerId, ExportRegistrationsDto dto);
}
