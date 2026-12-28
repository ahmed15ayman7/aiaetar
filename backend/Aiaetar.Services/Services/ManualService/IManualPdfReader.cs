using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.ManualService;

// Either the text of each page, in order, or why there is none.
public sealed record PdfPages(IReadOnlyList<string> Pages, ManualFailure? Failure = null);

public interface IManualPdfReader
{
    // Stops one page past maxPages, so the caller can tell a longer file without reading all of it.
    Task<PdfPages> ReadPagesAsync(string path, int maxPages, CancellationToken cancellationToken);

    // One page as a JPEG, for a page whose text is a picture.
    Task<byte[]> RenderPageAsync(string path, int page, CancellationToken cancellationToken);
}
