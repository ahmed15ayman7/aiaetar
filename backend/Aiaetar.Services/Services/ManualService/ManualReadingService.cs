using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.ManualSpecifications;
using Aiaetar.Services.Services.AssistantService;
using Aiaetar.Services.Services.FileService;

namespace Aiaetar.Services.Services.ManualService;

public class ManualReadingService(
    IUnitOfWork unitOfWork,
    IFileService fileService,
    IFileStorage storage,
    IManualPdfReader reader,
    IChatModel model,
    TimeProvider timeProvider,
    ILogger<ManualReadingService> logger) : IManualReadingService
{
    public const int MaxPages = 600;
    public const int MaxAttempts = 5;

    // Pages read together and saved at once: enough to be quick, few enough that a restart repeats little.
    private const int BatchSize = 4;

    // How long a manual is left alone after a try: the wait before the next one, and what keeps a second instance off
    // it while this one reads.
    private static readonly TimeSpan Lease = TimeSpan.FromMinutes(3);

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<bool> ReadNextAsync(CancellationToken cancellationToken)
    {
        var manual = (await unitOfWork.Repository<FacilityManual, Guid>().ListAllWithSpecForUpdateAsync(ManualWithSpecs.DueForReading(Now))).FirstOrDefault();
        if (manual is null)
            return false;

        if (manual.Attempts >= MaxAttempts)
        {
            await FailAsync(manual, ManualFailure.Unavailable, cancellationToken);
            return true;
        }

        // Counted before the work, so a manual that brings the process down is not tried for ever.
        manual.Attempts++;
        manual.NextAttemptAt = Now + Lease;
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var path = Path.Combine(Path.GetTempPath(), $"manual-{Guid.NewGuid():N}.pdf");
        try
        {
            if (await fileService.OpenTrustedAsync(manual.FileId) is not { } file)
            {
                await FailAsync(manual, ManualFailure.Damaged, cancellationToken);
                return true;
            }

            await using (file.Content)
            await using (var copy = File.Create(path))
                await file.Content.CopyToAsync(copy, cancellationToken);
            await ReadAsync(manual, path, cancellationToken);
            return true;
        }
        finally
        {
            File.Delete(path);
        }
    }

    private async Task ReadAsync(FacilityManual manual, string path, CancellationToken cancellationToken)
    {
        var pdf = await reader.ReadPagesAsync(path, MaxPages, cancellationToken);
        if ((pdf.Failure ?? (pdf.Pages.Count > MaxPages ? ManualFailure.TooManyPages : null)) is { } failure)
        {
            await FailAsync(manual, failure, cancellationToken);
            return;
        }

        manual.PageCount = pdf.Pages.Count;
        while (manual.PagesRead < manual.PageCount)
        {
            var first = manual.PagesRead + 1;
            var pages = await Task.WhenAll(pdf.Pages.Skip(manual.PagesRead).Take(BatchSize)
                .Select((raw, i) => ReadPageAsync(manual, path, first + i, ManualText.Clean(raw), cancellationToken)));
            var lastTry = manual.Attempts >= MaxAttempts;
            // A page the model never answered about counts as unreadable only once trying again has not helped.
            if (!lastTry && pages.Any(p => p is null))
                return;

            var read = pages.Select((p, i) => p ?? new FacilityManualPage { ManualId = manual.Id, Number = first + i, Readable = false }).ToList();
            var withText = read.Where(p => p.Text.Length > 0).ToList();
            if (withText.Count > 0)
            {
                var vectors = await model.EmbedAsync(withText.Select(p => p.Text).ToList(), cancellationToken);
                if (vectors is null)
                {
                    if (lastTry)
                        await FailAsync(manual, ManualFailure.Unavailable, cancellationToken);
                    return;
                }

                for (var i = 0; i < withText.Count; i++)
                    withText[i].Embedding = ManualText.ToBytes(vectors[i]);
            }

            await unitOfWork.Repository<FacilityManualPage, Guid>().AddRangeAsync(read);
            manual.PagesRead += read.Count;
            manual.Attempts = 1;
            manual.NextAttemptAt = Now + Lease;
            manual.UpdatedAt = Now;
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }

        await FinishAsync(manual, cancellationToken);
    }

    // Null when the page needs its picture read and the model did not answer.
    private async Task<FacilityManualPage?> ReadPageAsync(FacilityManual manual, string path, int number, string text, CancellationToken cancellationToken)
    {
        var page = new FacilityManualPage { ManualId = manual.Id, Number = number, Text = text };
        if (!ManualText.NeedsPicture(text))
            return page;

        var seen = await model.ReadPictureAsync(await reader.RenderPageAsync(path, number, cancellationToken), cancellationToken);
        if (seen is null)
            return null;
        page.Readable = seen.Readable;
        page.Text = seen.Readable ? ManualText.Clean(seen.Text) : string.Empty;
        return page;
    }

    // The new manual takes over and the ones before it go, in one save.
    private async Task FinishAsync(FacilityManual manual, CancellationToken cancellationToken)
    {
        if (await unitOfWork.Repository<FacilityManualPage, Guid>().CountWithSpecAsync(ManualPageWithSpecs.Searchable(manual.Id)) == 0)
        {
            await FailAsync(manual, ManualFailure.NoText, cancellationToken);
            return;
        }

        manual.Status = ManualStatus.Ready;
        manual.UpdatedAt = Now;
        var older = (await unitOfWork.Repository<FacilityManual, Guid>().ListAllWithSpecForUpdateAsync(ManualWithSpecs.OfFacility(manual.FacilityId)))
            .Where(m => m.CreatedAt < manual.CreatedAt).ToList();
        var files = await unitOfWork.StageManualRemovalAsync(older);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await storage.RemoveAsync(files);
        logger.LogInformation("Manual {ManualId} is ready: {Pages} pages", manual.Id, manual.PageCount);
    }

    private async Task FailAsync(FacilityManual manual, ManualFailure failure, CancellationToken cancellationToken)
    {
        logger.LogWarning("Reading manual {ManualId} stopped: {Failure}", manual.Id, failure);
        manual.Status = ManualStatus.Failed;
        manual.Failure = failure;
        manual.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync(cancellationToken);
    }
}
