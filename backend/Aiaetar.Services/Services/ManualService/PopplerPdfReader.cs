using System.Diagnostics;
using System.Globalization;

using Microsoft.Extensions.Logging;

using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.ManualService;

// Poppler's command-line tools (poppler-utils in the Dockerfile): they put Arabic back in reading order, and a crash on
// a broken file ends their process, not ours.
public class PopplerPdfReader(ILogger<PopplerPdfReader> logger) : IManualPdfReader
{
    private static readonly TimeSpan Timeout = TimeSpan.FromMinutes(2);

    public async Task<PdfPages> ReadPagesAsync(string path, int maxPages, CancellationToken cancellationToken)
    {
        var output = path + ".txt";
        try
        {
            // -layout keeps a table's row on one line.
            var (exit, error) = await RunAsync("pdftotext",
                ["-layout", "-enc", "UTF-8", "-l", (maxPages + 1).ToString(CultureInfo.InvariantCulture), path, output], cancellationToken);
            if (exit != 0 || !File.Exists(output))
            {
                logger.LogWarning("pdftotext refused a manual with exit code {ExitCode}", exit);
                return new PdfPages([], error.Contains("password", StringComparison.OrdinalIgnoreCase) ? ManualFailure.Protected : ManualFailure.Damaged);
            }

            // Every page ends with a form feed, the last one too.
            var pages = (await File.ReadAllTextAsync(output, cancellationToken)).Split('\f')[..^1];
            return pages.Length == 0 ? new PdfPages([], ManualFailure.Damaged) : new PdfPages(pages);
        }
        finally
        {
            File.Delete(output);
        }
    }

    public async Task<byte[]> RenderPageAsync(string path, int page, CancellationToken cancellationToken)
    {
        var number = page.ToString(CultureInfo.InvariantCulture);
        var stem = $"{path}-{number}";
        try
        {
            // A fixed longest side, whatever page size the file declares.
            var (exit, _) = await RunAsync("pdftoppm", ["-f", number, "-l", number, "-singlefile", "-scale-to", "1800", "-jpeg", path, stem], cancellationToken);
            return exit == 0
                ? await File.ReadAllBytesAsync(stem + ".jpg", cancellationToken)
                : throw new InvalidOperationException($"pdftoppm exited with {exit} on page {page}.");
        }
        finally
        {
            File.Delete(stem + ".jpg");
        }
    }

    private static async Task<(int Exit, string Error)> RunAsync(string tool, string[] arguments, CancellationToken cancellationToken)
    {
        using var process = Process.Start(new ProcessStartInfo(tool, arguments) { RedirectStandardError = true, UseShellExecute = false })!;
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(Timeout);
        try
        {
            var error = await process.StandardError.ReadToEndAsync(timeout.Token);
            await process.WaitForExitAsync(timeout.Token);
            return (process.ExitCode, error);
        }
        catch (OperationCanceledException)
        {
            process.Kill(entireProcessTree: true);
            cancellationToken.ThrowIfCancellationRequested();
            throw new TimeoutException($"{tool} did not finish in {Timeout.TotalMinutes} minutes.");
        }
    }
}
