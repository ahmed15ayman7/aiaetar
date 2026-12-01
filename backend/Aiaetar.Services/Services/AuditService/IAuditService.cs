using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.AuditService.Dtos;

namespace Aiaetar.Services.Services.AuditService;

// Reading the trail. Writing happens by itself (AuditInterceptor), plus the few events services record.
public interface IAuditService
{
    Task<ServiceResult<PaginatedResultDto<AuditEntryDto>>> GetAsync(AuditQueryDto query);
}
