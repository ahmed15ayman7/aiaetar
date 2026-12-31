using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.CertificateService.Dtos;
using Aiaetar.Services.Services.FileService.Dtos;

namespace Aiaetar.Services.Services.CertificateService;

public interface ICertificateService
{
    Task<ServiceResult<IReadOnlyList<CertificateTemplateDto>>> GetTemplatesAsync();

    Task<ServiceResult<PaginatedResultDto<CertificateProfileDto>>> GetAllAsync(CertificateQueryDto query);
    Task<ServiceResult<CertificateDetailsDto>> GetDetailsAsync(Guid id);
    Task<ServiceResult<CertificateStatsDto>> GetStatsAsync();

    // "مستني اعتمادك": certificates with a version waiting for approval, oldest first.
    Task<ServiceResult<PaginatedResultDto<CertificateProfileDto>>> GetApprovalQueueAsync(int pageIndex, int pageSize);

    Task<ServiceResult<CertificateDetailsDto>> CreateDraftAsync(Guid callerId, CreateCertificateDraftDto dto);
    Task<ServiceResult<CertificateDetailsDto>> UpdateDraftAsync(Guid callerId, Guid id, UpdateCertificateDraftDto dto);
    Task<ServiceResult<CertificateDetailsDto>> SetFilesAsync(Guid callerId, Guid id, CertificateFilesDto dto);
    Task<ServiceResult<CertificateDetailsDto>> SubmitAsync(Guid callerId, Guid id);

    // Someone other than the preparer, with a fresh 2FA code. Reserves the serial on first approval.
    Task<ServiceResult<CertificateDetailsDto>> ApproveAsync(Guid callerId, Guid id, ApproveCertificateDto dto);
    Task<ServiceResult<CertificateDetailsDto>> ReturnAsync(Guid callerId, Guid id, ReturnCertificateDto dto);
    Task<ServiceResult<FileDownload>> ExportAsync(Guid callerId, ExportCertificatesDto dto);
    Task<ServiceResult<BulkApproveResultDto>> PreviewBulkApproveAsync(Guid callerId, BulkApprovePreviewDto dto);
    Task<ServiceResult<BulkApproveResultDto>> BulkApproveAsync(Guid callerId, BulkApproveDto dto);

    Task<ServiceResult<CertificateDetailsDto>> RequestCorrectionAsync(Guid callerId, Guid id, CorrectionDto dto);
    Task<ServiceResult<CertificateDetailsDto>> SuspendAsync(Guid callerId, Guid id, SuspendCertificateDto dto);
    Task<ServiceResult<CertificateDetailsDto>> ReinstateAsync(Guid callerId, Guid id, ReinstateCertificateDto dto);
    Task<ServiceResult<CertificateDetailsDto>> RevokeAsync(Guid callerId, Guid id, RevokeCertificateDto dto);
    // A draft, or a revoked certificate when the caller may revoke (an issued record leaving the registers).
    Task<ServiceResult> DeleteAsync(Guid id, bool mayDeleteRevoked);
}
