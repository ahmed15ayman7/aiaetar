using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService.Dtos;

namespace Aiaetar.Services.Services.CertificatePdfService;

public interface ICertificatePdfService
{
    // Renders, signs and stores up to batchSize approved versions waiting for a PDF. Returns how many it rendered.
    Task<int> RenderPendingAsync(int batchSize, CancellationToken cancellationToken = default);

    // The signed PDF of an approved version: the current one when version is null.
    Task<ServiceResult<FileDownload>> GetPdfAsync(Guid certificateId, int? version, bool english = false);

    // True when every file given is an uploaded PDF the job will be able to sign. Asked before approval: after it, the
    // number is spent.
    Task<bool> CanSignAsync(params Guid?[] fileIds);

    // The certificate's QR on its own, as SVG or PNG, for artwork that is not printed from this system.
    Task<ServiceResult<FileDownload>> GetQrAsync(Guid certificateId, string format, CancellationToken cancellationToken = default);

    // Sends a version whose PDF failed back to the job.
    Task<ServiceResult> RetryAsync(Guid callerId, Guid certificateId, int? version);
}
