namespace Aiaetar.Services.Services.CertificatePdfService;

public interface IPdfRenderer
{
    // A4 landscape PDF of a self-contained HTML page (fonts and images inlined).
    Task<byte[]> RenderAsync(string html, CancellationToken cancellationToken = default);

    // The same page as a PNG image (the verification page's preview).
    Task<byte[]> RenderPreviewAsync(string html, CancellationToken cancellationToken = default);

    // A square PNG of the page, for the standalone QR image that is placed on artwork rather than printed here.
    Task<byte[]> RenderSquareAsync(string html, int pixels, CancellationToken cancellationToken = default);
}
