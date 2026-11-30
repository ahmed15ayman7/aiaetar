using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.CertificateService.Dtos;

namespace Aiaetar.Services.Services.CertificateService;

// Temporary approval delegation (scope): the CEO lends certificates.approve for a period; it ends by itself.
public interface IDelegationService
{
    Task<ServiceResult<IReadOnlyList<DelegationDto>>> GetActiveAsync();
    Task<ServiceResult<DelegationDto>> CreateAsync(Guid callerId, CreateDelegationDto dto);
    Task<ServiceResult> RevokeAsync(Guid callerId, Guid id);
}
