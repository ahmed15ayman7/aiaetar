namespace Aiaetar.Services.Services.CertificatePdfService;

public interface IPdfSigner
{
    // Returns the PDF with an embedded PAdES (ETSI.CAdES.detached) signature over the whole document.
    Task<byte[]> SignAsync(byte[] pdf);
}
