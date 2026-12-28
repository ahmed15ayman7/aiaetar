using Aiaetar.Services.Services.ManualService;

namespace Aiaetar.WebAPI.Tests.Common;

// Stands in for Poppler, which a test machine may not have: every PDF has these pages.
public sealed class FakeManualPdfReader : IManualPdfReader
{
    public PdfPages Result { get; set; } = new([]);

    public Task<PdfPages> ReadPagesAsync(string path, int maxPages, CancellationToken cancellationToken) => Task.FromResult(Result);

    public Task<byte[]> RenderPageAsync(string path, int page, CancellationToken cancellationToken) => Task.FromResult<byte[]>([1]);
}
