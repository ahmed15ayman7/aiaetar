using System.Globalization;
using System.Text;

using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Repository.Specifications.NotificationSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.SettingsService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.VerificationService;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.CertificatePdfService;

public class CertificatePdfService(
    IUnitOfWork unitOfWork,
    IFileService fileService,
    IPdfRenderer renderer,
    IPdfSigner signer,
    [FromKeyedServices(DataEnvironment.DataCache)] IDistributedCache cache,
    INotificationService notifications,
    IOptions<PdfSettings> settings,
    IOptions<UrlSettings> urls,
    ISystemSettingsService systemSettings,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<CertificatePdfService> logger) : ICertificatePdfService
{
    // The QR the PDF draws is 27.66mm square (49 modules: 37 of code and six of quiet zone each side); the standalone
    // PNG is the same drawing at 800px, which is 16.3 pixels per module - enough for print, and a size the decoder
    // actually reads (see CertificateQrSvgTests: the drawing decodes at some raster sizes and not others, so the file
    // ships at a size that is checked).
    private const double QrPrintMillimetres = 27.66;
    private const int QrPngPixels = 800;

    // After this many failed attempts a version stays Failed until someone retries it.
    public const int MaxAttempts = 5;

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<int> RenderPendingAsync(int batchSize, CancellationToken cancellationToken = default)
    {
        var batch = await unitOfWork.Repository<CertificateVersion, Guid>().ListAllWithSpecAsync(CertificateVersionWithSpecs.PendingPdf(batchSize));
        var rendered = 0;
        foreach (var candidate in batch)
        {
            cancellationToken.ThrowIfCancellationRequested();
            if (!await unitOfWork.TryClaimPdfRenderAsync(candidate.Id, candidate.PdfAttempts, Now, cancellationToken))
                continue; // another instance took it

            if (await RenderOneAsync(candidate.Id, cancellationToken))
                rendered++;
        }

        return rendered;
    }

    public async Task<ServiceResult<FileDownload>> GetPdfAsync(Guid certificateId, int? version, bool english = false)
    {
        var certificate = await unitOfWork.Repository<Certificate, Guid>().GetByIdWithSpecAsync(new CertificateWithSpecs(certificateId));
        if (certificate is null)
            return ServiceResult<FileDownload>.NotFound(localizer["Certificates.NotFound", certificateId], "Certificates.NotFound");

        var number = version ?? certificate.CurrentVersion;
        var target = certificate.Versions.FirstOrDefault(v =>
            v.Number == number && v.State is CertificateVersionState.Approved or CertificateVersionState.Superseded);
        if (target is null)
            return ServiceResult<FileDownload>.NotFound(localizer["Certificates.PdfNotFound"], "Certificates.PdfNotFound");

        if (target.PdfStatus == PdfStatus.Rendered && english && target.PdfEnFileId is null)
            return ServiceResult<FileDownload>.NotFound(localizer["Certificates.PdfNotFound"], "Certificates.PdfNotFound");

        if (target.PdfStatus != PdfStatus.Rendered || (english ? target.PdfEnFileId : target.PdfFileId) is not { } fileId)
        {
            var code = target.PdfStatus == PdfStatus.Failed ? "Certificates.PdfFailed" : "Certificates.PdfPending";
            return ServiceResult<FileDownload>.Conflict(localizer[code], code);
        }

        var download = await fileService.OpenTrustedAsync(fileId);
        return download is null
            ? ServiceResult<FileDownload>.NotFound(localizer["Files.NotFound"], "Files.NotFound")
            : ServiceResult<FileDownload>.Ok(download with { FileName = $"{certificate.Serial}-v{target.Number}{(english ? "-en" : "")}.pdf" });
    }

    public async Task<ServiceResult<FileDownload>> GetQrAsync(Guid certificateId, string format, CancellationToken cancellationToken = default)
    {
        var certificate = await unitOfWork.Repository<Certificate, Guid>().GetByIdWithSpecAsync(new CertificateWithSpecs(certificateId));
        if (certificate is null)
            return ServiceResult<FileDownload>.NotFound(localizer["Certificates.NotFound", certificateId], "Certificates.NotFound");

        // Drafts made before codes came with the draft get theirs at approval.
        if (certificate.VerifyCode is not { } code)
            return ServiceResult<FileDownload>.Conflict(localizer["Certificates.QrNotIssued"], "Certificates.QrNotIssued");

        var verifyUrl = (await systemSettings.GetEffectiveAsync()).VerifyUrl(code);
        var svg = CertificateQrSvg.Build(verifyUrl, CertificateAssets.Seal.Value, sizeMm: QrPrintMillimetres);
        var stem = $"{certificate.Serial ?? code}-qr";

        if (string.Equals(format, "png", StringComparison.OrdinalIgnoreCase))
        {
            var html = "<!doctype html><html><head><meta charset=\"utf-8\"><style>html,body{margin:0;padding:0;background:#fff}"
                + $"svg{{display:block;width:{QrPngPixels}px;height:{QrPngPixels}px}}</style></head><body>"
                + svg + "</body></html>";
            var png = await renderer.RenderSquareAsync(html, QrPngPixels, cancellationToken);
            return ServiceResult<FileDownload>.Ok(new FileDownload(new MemoryStream(png), "image/png", $"{stem}.png"));
        }

        var bytes = Encoding.UTF8.GetBytes(svg);
        return ServiceResult<FileDownload>.Ok(new FileDownload(new MemoryStream(bytes), "image/svg+xml", $"{stem}.svg"));
    }

    public async Task<ServiceResult> RetryAsync(Guid callerId, Guid certificateId, int? version)
    {
        var certificate = await unitOfWork.Repository<Certificate, Guid>().GetByIdWithSpecAsync(new CertificateWithSpecs(certificateId));
        if (certificate is null)
            return ServiceResult.NotFound(localizer["Certificates.NotFound", certificateId], "Certificates.NotFound");

        var number = version ?? certificate.CurrentVersion;
        var target = certificate.Versions.FirstOrDefault(v => v.Number == number);
        if (target is null || target.PdfStatus != PdfStatus.Failed)
            return ServiceResult.Conflict(localizer["Certificates.PdfNotFailed"], "Certificates.PdfNotFailed");

        var tracked = (await unitOfWork.Repository<CertificateVersion, Guid>().GetByIdAsync(target.Id))!;
        tracked.PdfStatus = PdfStatus.Pending;
        tracked.PdfAttempts = 0;
        tracked.PdfError = null;
        tracked.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("User {CallerId} queued the PDF of certificate {CertificateId} v{Version} again", callerId, certificateId, number);
        return ServiceResult.Ok(localizer["Certificates.PdfQueued"]);
    }

    public async Task<bool> CanSignAsync(params Guid?[] fileIds)
    {
        foreach (var fileId in fileIds.OfType<Guid>())
        {
            if (await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(fileId) is not { Bucket: FileBucket.Documents, ContentType: "application/pdf" })
                return false;
            try
            {
                await signer.SignAsync(await ReadAsync(fileId));
            }
            catch (Exception ex)
            {
                // Locked with a password, or damaged: whatever the reason, the job would fail the same way.
                logger.LogWarning(ex, "Uploaded certificate {FileId} cannot be signed", fileId);
                return false;
            }
        }

        return true;
    }

    private async Task<byte[]> ReadAsync(Guid fileId)
    {
        var download = await fileService.OpenTrustedAsync(fileId) ?? throw new FileNotFoundException($"File {fileId} is missing from storage.");
        await using var content = download.Content;
        using var buffer = new MemoryStream();
        await content.CopyToAsync(buffer);
        return buffer.ToArray();
    }

    private async Task<bool> RenderOneAsync(Guid versionId, CancellationToken cancellationToken)
    {
        var version = await unitOfWork.Repository<CertificateVersion, Guid>().GetByIdWithSpecAsync(new CertificateVersionWithSpecs(versionId));
        var tracked = await unitOfWork.Repository<CertificateVersion, Guid>().GetByIdAsync(versionId);
        if (version?.Certificate?.Template is null || tracked is null)
            return false;

        var certificate = version.Certificate;
        try
        {
            byte[] pdf;
            byte[]? pdfEn = null, png = null;
            if ((version.SourceFileArId ?? version.SourceFileId) is { } uploaded)
            {
                // shortcut: no preview picture of an uploaded certificate, the public page offers its PDFs; draw page one if the institute asks.
                pdf = await signer.SignAsync(await ReadAsync(uploaded));
                if (version is { SourceFileArId: not null, SourceFileId: { } english })
                    pdfEn = await signer.SignAsync(await ReadAsync(english));
            }
            else
            {
                var model = BuildModel(certificate, version, await systemSettings.GetEffectiveAsync());
                pdf = await signer.SignAsync(await renderer.RenderAsync(CertificateHtml.For(model), cancellationToken));
                png = await renderer.RenderPreviewAsync(CertificateHtml.For(model, preview: true), cancellationToken);
            }

            var stem = $"{certificate.Serial}/v{version.Number}-{Guid.CreateVersion7():N}";
            var name = $"{certificate.Serial}-v{version.Number}";
            var file = await fileService.StageGeneratedAsync(FileBucket.Certificates, $"{stem}.pdf", pdf, "application/pdf", $"{name}.pdf");
            var fileEn = pdfEn is null ? null : await fileService.StageGeneratedAsync(FileBucket.Certificates, $"{stem}-en.pdf", pdfEn, "application/pdf", $"{name}-en.pdf");
            var preview = png is null ? null : await fileService.StageGeneratedAsync(FileBucket.Certificates, $"{stem}.png", png, "image/png", $"{name}.png");

            tracked.PdfFileId = file.Id;
            tracked.PdfEnFileId = fileEn?.Id;
            tracked.PdfEnSha256 = fileEn?.Sha256;
            tracked.PreviewFileId = preview?.Id;
            tracked.PdfSha256 = file.Sha256;
            tracked.PdfStatus = PdfStatus.Rendered;
            tracked.PdfError = null;
            tracked.PdfRenderedAt = Now;
            tracked.UpdatedAt = Now;

            // "Certificate ready", with this PDF attached, saved together with it. Only for the version the world sees
            // now, and once per version: a retried render doesn't email again.
            if (certificate.Status == CertificateStatus.Issued && version.State == CertificateVersionState.Approved
                && version.Number == certificate.CurrentVersion
                && await unitOfWork.Repository<EmailMessage, Guid>().CountWithSpecAsync(
                    EmailMessageWithSpecs.ForRelated(version.Number > 1 ? EmailTemplateCatalog.CertificateCorrected : EmailTemplateCatalog.CertificateReady, [version.Id])) == 0)
                await notifications.QueueCertificateReadyAsync(certificate, version, file);

            await unitOfWork.SaveChangesAsync(cancellationToken);
            logger.LogInformation("Rendered the PDF of {Serial} v{Version} ({Size} bytes)", certificate.Serial, version.Number, pdf.Length);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // The job must go on to the next version; this one is retried on a later cycle, up to MaxAttempts.
            logger.LogError(ex, "PDF of {Serial} v{Version} failed (attempt {Attempt})", certificate.Serial, version.Number, tracked.PdfAttempts);
            await MarkFailedAsync(versionId, ex.Message, cancellationToken);
            return false;
        }

        // The verification page now has a PDF and a preview to offer. Outside the try: the PDF is saved either way.
        await cache.RemoveAsync(VerificationCacheKeys.Code(certificate.VerifyCode!), cancellationToken);
        return true;
    }

    private async Task MarkFailedAsync(Guid versionId, string error, CancellationToken cancellationToken)
    {
        // Drop whatever the failed attempt staged (a file row, half-set fields) before recording the failure.
        unitOfWork.ClearTracking();
        var tracked = await unitOfWork.Repository<CertificateVersion, Guid>().GetByIdAsync(versionId);
        if (tracked is null)
            return;
        tracked.PdfError = error.Length > 500 ? error[..500] : error;
        if (tracked.PdfAttempts >= MaxAttempts)
            tracked.PdfStatus = PdfStatus.Failed;
        tracked.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync(cancellationToken);
    }

    private CertificatePdfModel BuildModel(Certificate certificate, CertificateVersion version, EffectiveSettings system)
    {
        var template = certificate.Template!;
        var values = new Dictionary<string, string>();
        if ((version.ProgramTitleAr ?? version.ProgramTitle) is { } program)
            values["prog"] = program;
        if (version.Hours is { } hours)
            values["hours"] = hours.ToString(CultureInfo.InvariantCulture);
        if (version.StartDate is { } from)
            values["from"] = from.ToString("yyyy/MM/dd", CultureInfo.InvariantCulture);
        if (version.EndDate is { } to)
            values["to"] = to.ToString("yyyy/MM/dd", CultureInfo.InvariantCulture);
        foreach (var (key, value) in version.Fields)
            values[key] = value; // a template's own field (e.g. EXC's "from" date) wins over the snapshot

        var pdf = settings.Value;
        var hasArabicName = !string.IsNullOrWhiteSpace(version.HolderNameAr);
        return new CertificatePdfModel(
            TemplateCode: template.TypeCode,
            TemplateNameAr: template.NameAr ?? template.Name,
            TemplateName: template.Name,
            Intro: template.Intro,
            Lead: template.Lead,
            Subject: template.Subject,
            Tail: template.Tail,
            Values: values,
            HolderNameAr: hasArabicName ? version.HolderNameAr! : version.HolderName,
            HolderName: hasArabicName ? version.HolderName : string.Empty,
            Serial: certificate.Serial!,
            IssuedAt: certificate.IssuedAt ?? version.DecidedAt ?? Now,
            ExpiresAt: certificate.ExpiresAt,
            Version: version.Number,
            VerifyUrl: system.VerifyUrl(certificate.VerifyCode!),
            InstituteNameAr: system.InstituteNameAr,
            SignatoryTitle: pdf.SignatoryTitle,
            SignatoryName: pdf.SignatoryName);
    }
}
