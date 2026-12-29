using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.ProgramService.Dtos;

namespace Aiaetar.Services.Services.ProgramService;

public interface ICohortService
{
    Task<ServiceResult<PaginatedResultDto<CohortProfileDto>>> GetAllAsync(CohortQueryDto query);
    Task<ServiceResult<CohortDetailsDto>> GetDetailsAsync(Guid id);
    Task<ServiceResult<CohortDetailsDto>> CreateAsync(CreateCohortDto dto);
    Task<ServiceResult<CohortDetailsDto>> UpdateAsync(Guid id, UpdateCohortDto dto);

    // A facility pays once for its whole cohort: one confirmation marks everyone in it paid (scope).
    Task<ServiceResult<CohortDetailsDto>> LinkFacilityAsync(Guid callerId, Guid id, LinkCohortFacilityDto dto);
    Task<ServiceResult<CohortDetailsDto>> ConfirmContractPaymentAsync(Guid callerId, Guid id, ConfirmContractPaymentDto dto);
    // A receipt the facility sent from its portal that is not a payment: it goes back with the reason.
    Task<ServiceResult<CohortDetailsDto>> RejectContractReceiptAsync(Guid callerId, Guid id, RejectContractReceiptDto dto);
    Task<ServiceResult> DeleteAsync(Guid id);
}
