using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using PuppeteerSharp;
using PuppeteerSharp.Media;

using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.CertificatePdfService;

// One headless Chromium for the process (Singleton), started on first use and restarted if it dies. Renders one
// page at a time: certificates are rendered by a single background job, so there is nothing to gain from more.
public sealed class ChromiumPdfRenderer(IOptions<PdfSettings> options, ILogger<ChromiumPdfRenderer> logger) : IPdfRenderer, IAsyncDisposable
{
    private readonly SemaphoreSlim _gate = new(1, 1);
    private IBrowser? _browser;

    public Task<byte[]> RenderAsync(string html, CancellationToken cancellationToken = default) =>
        WithPageAsync(html, page => page.PdfDataAsync(new PdfOptions
        {
            Format = PaperFormat.A4,
            Landscape = true,
            PrintBackground = true,
            PreferCSSPageSize = true,
            MarginOptions = new MarginOptions { Top = "0", Right = "0", Bottom = "0", Left = "0" },
        }), viewport: null, cancellationToken);

    // A4 landscape at 96 dpi is 1123 × 794 CSS pixels; scale 1.5 keeps the text sharp on phones.
    public Task<byte[]> RenderPreviewAsync(string html, CancellationToken cancellationToken = default) =>
        WithPageAsync(html, page => page.ScreenshotDataAsync(new ScreenshotOptions { Type = ScreenshotType.Png }),
            new ViewPortOptions { Width = 1123, Height = 794, DeviceScaleFactor = 1.5 }, cancellationToken);

    public Task<byte[]> RenderSquareAsync(string html, int pixels, CancellationToken cancellationToken = default) =>
        WithPageAsync(html, page => page.ScreenshotDataAsync(new ScreenshotOptions { Type = ScreenshotType.Png }),
            new ViewPortOptions { Width = pixels, Height = pixels, DeviceScaleFactor = 1 }, cancellationToken);

    private async Task<byte[]> WithPageAsync(string html, Func<IPage, Task<byte[]>> output, ViewPortOptions? viewport, CancellationToken cancellationToken)
    {
        var timeout = TimeSpan.FromSeconds(options.Value.RenderTimeoutSeconds);
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var browser = await BrowserAsync();
            await using var page = await browser.NewPageAsync();
            if (viewport is not null)
                await page.SetViewportAsync(viewport);

            // Everything is inlined: no request may leave the renderer.
            await page.SetRequestInterceptionAsync(true);
            page.Request += async (_, e) =>
            {
                if (e.Request.Url.StartsWith("data:", StringComparison.Ordinal))
                    await e.Request.ContinueAsync();
                else
                    await e.Request.AbortAsync();
            };

            await page.SetContentAsync(html, new SetContentOptions { Timeout = (int)timeout.TotalMilliseconds, WaitUntil = [WaitUntilNavigation.Load], CancellationToken = cancellationToken });
            await page.EvaluateExpressionAsync("document.fonts.ready");
            return await output(page);
        }
        finally
        {
            _gate.Release();
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_browser is not null)
            await _browser.DisposeAsync();
        _gate.Dispose();
    }

    private async Task<IBrowser> BrowserAsync()
    {
        if (_browser is { IsConnected: true })
            return _browser;

        if (_browser is not null)
            await _browser.DisposeAsync();

        var path = options.Value.ChromiumPath;
        if (string.IsNullOrWhiteSpace(path) || !File.Exists(path))
            throw new InvalidOperationException($"Chromium not found at Pdf:ChromiumPath ('{path}').");

        logger.LogInformation("Starting Chromium for PDF rendering");
        _browser = await Puppeteer.LaunchAsync(new LaunchOptions
        {
            Headless = true,
            ExecutablePath = path,

            // The container runs as a non-root user without user namespaces; the renderer only loads our own
            // inlined HTML with every network request blocked, which is what the sandbox would otherwise protect.
            Args = ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--font-render-hinting=none"],
        });
        return _browser;
    }
}
