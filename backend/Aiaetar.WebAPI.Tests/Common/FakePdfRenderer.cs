using PdfSharp.Drawing;
using PdfSharp.Pdf;

using Aiaetar.Services.Services.CertificatePdfService;

namespace Aiaetar.WebAPI.Tests.Common;

// Stands in for Chromium in tests: a real one-page PDF, made in-process, that the real PAdES signer then signs.
// Keeps the HTML it was given, so tests can check what would have been printed.
public sealed class FakePdfRenderer : IPdfRenderer
{
    public bool Fail { get; set; }
    public string? LastHtml { get; private set; }

    public string? LastPreviewHtml { get; private set; }

    public string? LastSquareHtml { get; private set; }

    public Task<byte[]> RenderSquareAsync(string html, int pixels, CancellationToken cancellationToken = default)
    {
        if (Fail)
            throw new InvalidOperationException("Renderer unavailable (test)");
        LastSquareHtml = html;
        return Task.FromResult(SampleFiles.Png);
    }

    public Task<byte[]> RenderPreviewAsync(string html, CancellationToken cancellationToken = default)
    {
        if (Fail)
            throw new InvalidOperationException("Renderer unavailable (test)");
        LastPreviewHtml = html;
        return Task.FromResult(SampleFiles.Png);
    }

    public Task<byte[]> RenderAsync(string html, CancellationToken cancellationToken = default)
    {
        if (Fail)
            throw new InvalidOperationException("Renderer unavailable (test)");

        LastHtml = html;
        using var document = new PdfDocument();
        var page = document.AddPage();
        using (var graphics = XGraphics.FromPdfPage(page))
            graphics.DrawRectangle(XBrushes.Navy, 20, 20, 100, 40);
        using var output = new MemoryStream();
        document.Save(output);
        return Task.FromResult(output.ToArray());
    }
}
