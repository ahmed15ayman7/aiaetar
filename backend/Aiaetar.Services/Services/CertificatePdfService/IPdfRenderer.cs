namespace Aiaetar.Services.Services.CertificatePdfService;

public interface IPdfRenderer
{
    // A4 landscape PDF of a self-contained HTML page (fonts and images inlined).
    Task<byte[]> RenderAsync(string html, CancellationToken cancellationToken = default);
}
