using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.VerificationService.Dtos;

namespace Aiaetar.Services.Services.VerificationService;

public interface IVerificationService
{
    // Public. Each check is logged, and failed checks count towards the human check.
    Task<ServiceResult<VerificationResultDto>> VerifyCodeAsync(string code, VerificationContext context);
    Task<ServiceResult<VerificationSearchResultDto>> SearchAsync(VerificationSearchDto dto, VerificationContext context);
    Task<ServiceResult<VerificationResultDto>> VerifyPdfAsync(Stream content, VerificationContext context);

    // Public downloads, for valid and expired certificates only.
    Task<ServiceResult<FileDownload>> GetPdfAsync(string code, bool english = false);
    Task<ServiceResult<FileDownload>> GetPreviewAsync(string code);

    // Lost certificate: always the same answer; an email goes out only if the number is registered with an email.
    Task<ServiceResult> RequestLostCertificatesAsync(LostCertificatesRequestDto dto, VerificationContext context);

    // The page that link opens: every certificate of that person, with what each status allows.
    Task<ServiceResult<VerificationSearchResultDto>> GetHolderCertificatesAsync(string token);

    Task<ServiceResult<VerificationReportDetailsDto>> SubmitReportAsync(CreateVerificationReportDto dto, Stream? file, string? fileName, VerificationContext context);

    // Staff (quality.view).
    Task<ServiceResult<PaginatedResultDto<VerificationAttemptDto>>> GetAttemptsAsync(VerificationAttemptQueryDto query);
    Task<ServiceResult<IReadOnlyList<MostVerifiedCertificateDto>>> GetMostVerifiedAsync(VerifiedCertificatesQueryDto query);
    Task<ServiceResult<PaginatedResultDto<VerificationReportProfileDto>>> GetReportsAsync(VerificationReportQueryDto query);
    Task<ServiceResult<VerificationReportDetailsDto>> GetReportAsync(Guid id);
    Task<ServiceResult<VerificationReportDetailsDto>> ReviewReportAsync(Guid callerId, Guid id, ReviewVerificationReportDto dto);
}
