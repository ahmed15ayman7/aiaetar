using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.BulkIssueService.Dtos;
using Aiaetar.Services.Services.FileService.Dtos;

namespace Aiaetar.Services.Services.BulkIssueService;

// Bulk issue from Excel (scope "الإصدار الجماعي"): upload → row-by-row preview → confirm → a background job drafts
// and submits one certificate per good row.
public interface IBulkIssueService
{
    ServiceResult<FileDownload> GetTemplate();

    // Reads and checks the sheet without issuing anything; the answer is the preview.
    Task<ServiceResult<BulkIssueJobDetailsDto>> PreviewAsync(Guid callerId, CreateBulkIssueDto dto, Stream content, string? fileName);

    Task<ServiceResult<PaginatedResultDto<BulkIssueJobProfileDto>>> GetAllAsync(int pageIndex, int pageSize);
    Task<ServiceResult<BulkIssueJobDetailsDto>> GetDetailsAsync(Guid id);
    Task<ServiceResult<BulkIssueJobDetailsDto>> ConfirmAsync(Guid callerId, Guid id, ConfirmBulkIssueDto dto);

    // The rows that were not issued, with why, as an .xlsx.
    Task<ServiceResult<FileDownload>> GetErrorReportAsync(Guid id);

    // Runs every confirmed upload; called by BulkIssueProcessingJob. Returns how many uploads it ran.
    Task<int> RunQueuedAsync(CancellationToken cancellationToken = default);
}
