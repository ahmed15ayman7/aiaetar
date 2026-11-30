using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService.Dtos;

namespace Aiaetar.Services.Services.CertificatePdfService;

public interface ICertificatePdfService
{
    // Renders, signs and stores up to batchSize approved versions waiting for a PDF. Returns how many it rendered.
    Task<int> RenderPendingAsync(int batchSize, CancellationToken cancellationToken = default);

    // The signed PDF of an approved version: the current one when version is null.
    Task<ServiceResult<FileDownload>> GetPdfAsync(Guid certificateId, int? version);

    // Sends a version whose PDF failed back to the job.
    Task<ServiceResult> RetryAsync(Guid callerId, Guid certificateId, int? version);
}
