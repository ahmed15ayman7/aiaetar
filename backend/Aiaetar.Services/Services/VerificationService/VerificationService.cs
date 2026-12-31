using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Data.Security;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Repository.Specifications.NotificationSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.PeopleSpecifications;
using Aiaetar.Repository.Specifications.VerificationSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.SettingsService;
using Aiaetar.Services.Services.PeopleService.Rules;
using Aiaetar.Services.Services.VerificationService.Dtos;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.VerificationService;

public class VerificationService(
    IUnitOfWork unitOfWork,
    IFileService fileService,
    IFieldEncryptor encryptor,
    ITurnstileVerifier turnstile,
    INotificationService notifications,
    IInAppNotificationService inApp,
    LinkTokens linkTokens,
    IDistributedCache cache,
    IOptions<VerificationSettings> settings,
    IOptions<UrlSettings> urls,
    ISystemSettingsService systemSettings,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<VerificationService> logger) : IVerificationService
{
    // Crockford Base32, as the codes are generated (CertificateService).
    private const string CodeAlphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    private const string ApiBase = "/api/v1/public/verify";

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<VerificationResultDto>> VerifyCodeAsync(string code, VerificationContext context)
    {
        if (await ChallengeAsync(context) is { } challenge)
            return ServiceResult<VerificationResultDto>.Fail(challenge.Message, challenge.Code, challenge.Status);

        var normalized = NormalizeCode(code);
        var snapshot = normalized is null ? null : await GetSnapshotAsync(normalized);
        var result = snapshot is null ? VerificationResult.NotFound : StatusOf(snapshot);

        await RecordAsync(VerificationMethod.Code, result, snapshot?.CertificateId, Truncate(code), nameMismatch: false, context);
        return ServiceResult<VerificationResultDto>.Ok(ToResult(result, snapshot, await systemSettings.GetEffectiveAsync()));
    }

    public async Task<ServiceResult<VerificationSearchResultDto>> SearchAsync(VerificationSearchDto dto, VerificationContext context)
    {
        if (await ChallengeAsync(context) is { } challenge)
            return ServiceResult<VerificationSearchResultDto>.Fail(challenge.Message, challenge.Code, challenge.Status);

        return dto.Serial is not null
            ? await SearchBySerialAsync(dto.Serial.Trim().ToUpperInvariant(), dto.FirstName, context)
            : await SearchByIdNumberAsync(dto, context);
    }

    public async Task<ServiceResult<VerificationResultDto>> VerifyPdfAsync(Stream content, VerificationContext context)
    {
        if (await ChallengeAsync(context) is { } challenge)
            return ServiceResult<VerificationResultDto>.Fail(challenge.Message, challenge.Code, challenge.Status);

        // Hash in a stream: the upload is never stored. Size is capped by the endpoint.
        var sha256 = Convert.ToHexStringLower(await SHA256.HashDataAsync(content));
        var version = (await unitOfWork.Repository<CertificateVersion, Guid>().ListAllWithSpecAsync(CertificateVersionWithSpecs.ByPdfSha256(sha256)))
            .FirstOrDefault();
        var snapshot = version?.Certificate?.VerifyCode is { } code ? await GetSnapshotAsync(code) : null;

        var result = snapshot is null ? VerificationResult.NotFound : StatusOf(snapshot);

        // A file from a version a correction replaced: "older version" with a link to the current one, unless the
        // certificate itself is no longer valid, which matters more.
        if (snapshot is not null && version!.State == CertificateVersionState.Superseded
            && result is VerificationResult.Valid or VerificationResult.Expired)
            result = VerificationResult.OlderVersion;

        await RecordAsync(VerificationMethod.Pdf, result, snapshot?.CertificateId, query: null, nameMismatch: false, context);
        return ServiceResult<VerificationResultDto>.Ok(ToResult(result, snapshot, await systemSettings.GetEffectiveAsync()));
    }

    public Task<ServiceResult<FileDownload>> GetPdfAsync(string code, bool english) =>
        english ? DownloadAsync(code, s => s.PdfEnFileId, "en.pdf") : DownloadAsync(code, s => s.PdfFileId, "pdf");

    public Task<ServiceResult<FileDownload>> GetPreviewAsync(string code) => DownloadAsync(code, s => s.PreviewFileId, "png");

    public async Task<ServiceResult> RequestLostCertificatesAsync(LostCertificatesRequestDto dto, VerificationContext context)
    {
        if (await ChallengeAsync(context) is { } challenge)
            return ServiceResult.Fail(challenge.Message, challenge.Code, challenge.Status);

        var type = dto.IdType is null ? IdDocumentType.NationalId : Enum.Parse<IdDocumentType>(dto.IdType, ignoreCase: true);
        var hash = encryptor.Hash(PersonalDataRules.IdHashInput(type, PersonalDataRules.NormalizeIdNumber(type, dto.IdNumber)));
        var person = await unitOfWork.Repository<Person, Guid>().GetByIdWithSpecAsync(PersonWithSpecs.ByIdNumberHash(hash));

        // Every request counts, registered or not: counting only misses would reveal registration through the human check.
        await CountFailureAsync(FailuresKey(context.IpAddress ?? "unknown"));

        if (person is not null
            && !string.IsNullOrWhiteSpace(person.Email)
            && await unitOfWork.Repository<Certificate, Guid>().CountWithSpecAsync(CertificateWithSpecs.AllIssuedForPerson(person.Id)) > 0
            && await unitOfWork.Repository<EmailMessage, Guid>().CountWithSpecAsync(new EmailMessageWithSpecs(new EmailMessageFilter(
                null, EmailTemplateCatalog.LostCertificates, person.Id, null, Now.AddHours(-1), null))) == 0)
        {
            // At most one such email an hour per person, so the form can't be used to flood someone's inbox.
            await notifications.QueueLostCertificatesAsync(person);
            await unitOfWork.SaveChangesAsync();
            logger.LogInformation("Lost-certificate link queued for person {PersonId}", person.Id);
        }

        return ServiceResult.Ok(localizer["Verification.LostRequestReceived"]);
    }

    public async Task<ServiceResult<VerificationSearchResultDto>> GetHolderCertificatesAsync(string token)
    {
        if (linkTokens.Read(LinkTokens.LostCertificates, token) is not { } personId)
        {
            logger.LogWarning("Lost-certificate link refused");
            return ServiceResult<VerificationSearchResultDto>.NotFound(localizer["Notifications.LinkInvalid"], "Notifications.LinkInvalid");
        }

        var certificates = await unitOfWork.Repository<Certificate, Guid>().ListAllWithSpecAsync(CertificateWithSpecs.AllIssuedForPerson(personId));
        var system = await systemSettings.GetEffectiveAsync();
        return ServiceResult<VerificationSearchResultDto>.Ok(new VerificationSearchResultDto
        {
            Results = certificates.OrderByDescending(c => c.IssuedAt).Select(c =>
            {
                var snapshot = ToSnapshot(c);
                return ToResult(StatusOf(snapshot), snapshot, system);
            }).ToList(),
        });
    }

    public async Task<ServiceResult<VerificationReportDetailsDto>> SubmitReportAsync(
        CreateVerificationReportDto dto, Stream? file, string? fileName, VerificationContext context)
    {
        Guid? fileId = null;
        if (file is not null)
        {
            var staged = await fileService.StageUploadAsync(FileBucket.Reports, file, fileName, uploadedById: null);
            if (!staged.Success)
                return staged.AsFailure<VerificationReportDetailsDto>();
            fileId = staged.Data!.Id;
        }

        var now = Now;
        var report = new VerificationReport
        {
            Name = dto.Name.Trim(),
            Organization = string.IsNullOrWhiteSpace(dto.Organization) ? null : dto.Organization.Trim(),
            Email = dto.Email.Trim(),
            Note = dto.Note.Trim(),
            TriedValue = string.IsNullOrWhiteSpace(dto.TriedValue) ? null : dto.TriedValue.Trim(),
            FileId = fileId,
            IpMasked = IpMasker.Mask(context.IpAddress),
            CreatedAt = now,
            UpdatedAt = now,
        };
        await unitOfWork.Repository<VerificationReport, Guid>().AddAsync(report);
        await inApp.QueueAsync(InAppNotificationEvents.VerificationReportReceived(report));
        await unitOfWork.SaveChangesAsync();
        await inApp.PublishAsync();

        // The CEO's and quality manager's dashboards list it (scope). No email: the scope doesn't ask for one.
        logger.LogInformation("Verification report {ReportId} received (file attached: {HasFile})", report.Id, fileId is not null);
        return ServiceResult<VerificationReportDetailsDto>.Created(ToDetails(report), localizer["Verification.ReportReceived"]);
    }

    public async Task<ServiceResult<PaginatedResultDto<VerificationAttemptDto>>> GetAttemptsAsync(VerificationAttemptQueryDto query)
    {
        var filter = new VerificationAttemptFilter(
            query.Result is null ? null : Enum.Parse<VerificationResult>(query.Result, ignoreCase: true),
            query.CertificateId,
            query.From?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
            query.To?.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc));
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var repo = unitOfWork.Repository<VerificationAttempt, Guid>();
        var items = await repo.ListAllWithSpecAsync(new VerificationAttemptWithSpecs(filter, paging));
        var total = await repo.CountWithSpecAsync(new VerificationAttemptWithSpecs(filter));
        var labels = await CertificateLabelsAsync(items.Where(a => a.CertificateId != null).Select(a => a.CertificateId!.Value));

        return ServiceResult<PaginatedResultDto<VerificationAttemptDto>>.Ok(new PaginatedResultDto<VerificationAttemptDto>(
            items.Select(a => new VerificationAttemptDto
            {
                Id = a.Id,
                Method = a.Method.ToString(),
                Result = a.Result.ToString(),
                CertificateId = a.CertificateId,
                CertificateSerial = a.CertificateId is { } c && labels.TryGetValue(c, out var l) ? l.Serial : null,
                HolderName = a.CertificateId is { } h && labels.TryGetValue(h, out var n) ? n.Holder : null,
                Query = a.Query,
                NameMismatch = a.NameMismatch,
                IpMasked = a.IpMasked,
                Country = a.Country,
                City = a.City,
                At = a.At,
            }).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<IReadOnlyList<MostVerifiedCertificateDto>>> GetMostVerifiedAsync(VerifiedCertificatesQueryDto query)
    {
        logger.LogInformation("Reading the most verified certificates from {From} to {To}", query.From, query.To);
        var top = await unitOfWork.TopVerifiedCertificatesAsync(
            query.From?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
            query.To?.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
            query.Take);
        var labels = await CertificateLabelsAsync(top.Select(t => t.CertificateId));
        return ServiceResult<IReadOnlyList<MostVerifiedCertificateDto>>.Ok(top.Select(t => new MostVerifiedCertificateDto
        {
            CertificateId = t.CertificateId,
            Serial = labels.GetValueOrDefault(t.CertificateId).Serial,
            HolderName = labels.GetValueOrDefault(t.CertificateId).Holder,
            Count = t.Count,
        }).ToList());
    }

    // Serial and holder for each certificate id, in one query (Architecture rule 11).
    private async Task<Dictionary<Guid, (string? Serial, string? Holder)>> CertificateLabelsAsync(IEnumerable<Guid> ids)
    {
        var distinct = ids.Distinct().ToList();
        if (distinct.Count == 0)
            return [];
        var certificates = await unitOfWork.Repository<Certificate, Guid>().ListAllWithSpecAsync(CertificateWithSpecs.Labels(distinct));
        return certificates.ToDictionary(c => c.Id, c => (c.Serial, c.Person is { } p
            ? LocalizedText.Pick(p.FullName, p.FullNameAr)
            : c.Facility is { } f ? LocalizedText.Pick(f.Name, f.NameAr) : null));
    }

    public async Task<ServiceResult<PaginatedResultDto<VerificationReportProfileDto>>> GetReportsAsync(VerificationReportQueryDto query)
    {
        var status = query.Status is null ? (VerificationReportStatus?)null : Enum.Parse<VerificationReportStatus>(query.Status, ignoreCase: true);
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var repo = unitOfWork.Repository<VerificationReport, Guid>();
        var spec = new VerificationReportWithSpecs(status, paging);
        var items = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);

        return ServiceResult<PaginatedResultDto<VerificationReportProfileDto>>.Ok(new PaginatedResultDto<VerificationReportProfileDto>(
            items.Select(r => new VerificationReportProfileDto
            {
                Id = r.Id,
                Name = r.Name,
                Organization = r.Organization,
                TriedValue = r.TriedValue,
                HasFile = r.FileId is not null,
                Status = r.Status.ToString(),
                CreatedAt = r.CreatedAt,
            }).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<VerificationReportDetailsDto>> GetReportAsync(Guid id)
    {
        var report = await unitOfWork.Repository<VerificationReport, Guid>().GetByIdAsync(id);
        return report is null ? ReportNotFound(id) : ServiceResult<VerificationReportDetailsDto>.Ok(ToDetails(report));
    }

    public async Task<ServiceResult<VerificationReportDetailsDto>> ReviewReportAsync(Guid callerId, Guid id, ReviewVerificationReportDto dto)
    {
        logger.LogInformation("User {CallerId} marking verification report {ReportId} reviewed", callerId, id);
        var report = await unitOfWork.Repository<VerificationReport, Guid>().GetByIdAsync(id);
        if (report is null)
            return ReportNotFound(id);
        if (report.Status == VerificationReportStatus.Reviewed)
            return ServiceResult<VerificationReportDetailsDto>.Conflict(localizer["Verification.ReportAlreadyReviewed"], "Verification.ReportAlreadyReviewed");

        var now = Now;
        report.Status = VerificationReportStatus.Reviewed;
        report.ReviewedById = callerId;
        report.ReviewedAt = now;
        report.ReviewNote = string.IsNullOrWhiteSpace(dto.Note) ? null : dto.Note.Trim();
        report.UpdatedAt = now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<VerificationReportDetailsDto>.Ok(ToDetails(report), localizer["Verification.ReportReviewed"]);
    }

    private async Task<ServiceResult<VerificationSearchResultDto>> SearchBySerialAsync(string serial, string firstName, VerificationContext context)
    {
        var certificate = await unitOfWork.Repository<Certificate, Guid>().GetByIdWithSpecAsync(CertificateWithSpecs.BySerial(serial));
        var snapshot = certificate is null ? null : ToSnapshot(certificate);

        // A real serial with the wrong name looks exactly like an unknown serial from outside.
        var nameMismatch = snapshot is not null && !NameMatcher.FirstNameMatches(firstName, snapshot.HolderName, snapshot.HolderNameAr);
        var result = snapshot is null || nameMismatch ? VerificationResult.NotFound : StatusOf(snapshot);

        await RecordAsync(VerificationMethod.Serial, result, certificate?.Id, Truncate(serial), nameMismatch, context);
        return ServiceResult<VerificationSearchResultDto>.Ok(new VerificationSearchResultDto
        {
            Results = result == VerificationResult.NotFound ? [] : [ToResult(result, snapshot, await systemSettings.GetEffectiveAsync())],
        });
    }

    private async Task<ServiceResult<VerificationSearchResultDto>> SearchByIdNumberAsync(VerificationSearchDto dto, VerificationContext context)
    {
        var type = dto.IdType is null ? IdDocumentType.NationalId : Enum.Parse<IdDocumentType>(dto.IdType, ignoreCase: true);
        var hash = encryptor.Hash(PersonalDataRules.IdHashInput(type, PersonalDataRules.NormalizeIdNumber(type, dto.IdNumber!)));
        var person = await unitOfWork.Repository<Person, Guid>().GetByIdWithSpecAsync(PersonWithSpecs.ByIdNumberHash(hash));

        var nameMismatch = person is not null && !NameMatcher.FirstNameMatches(dto.FirstName, person.FullName, person.FullNameAr);
        var certificates = person is null || nameMismatch
            ? []
            : await unitOfWork.Repository<Certificate, Guid>().ListAllWithSpecAsync(CertificateWithSpecs.ValidForPerson(person.Id, Now));

        // Scope: only currently valid certificates, and the ID number never appears in the answer or the log.
        var system = await systemSettings.GetEffectiveAsync();
        var results = certificates.Select(c => ToResult(VerificationResult.Valid, ToSnapshot(c), system)).ToList();
        await RecordAsync(VerificationMethod.IdNumber, results.Count == 0 ? VerificationResult.NotFound : VerificationResult.Valid,
            results.Count == 1 ? certificates[0].Id : null, query: null, nameMismatch, context);
        return ServiceResult<VerificationSearchResultDto>.Ok(new VerificationSearchResultDto { Results = results });
    }

    private async Task<ServiceResult<FileDownload>> DownloadAsync(string code, Func<VerificationSnapshot, Guid?> pick, string extension)
    {
        var normalized = NormalizeCode(code);
        var snapshot = normalized is null ? null : await GetSnapshotAsync(normalized);

        // Scope: no download or image for a suspended or revoked certificate.
        if (snapshot is null || StatusOf(snapshot) is not (VerificationResult.Valid or VerificationResult.Expired) || pick(snapshot) is not { } fileId)
            return ServiceResult<FileDownload>.NotFound(localizer["Verification.FileUnavailable"], "Verification.FileUnavailable");

        var download = await fileService.OpenTrustedAsync(fileId);
        return download is null
            ? ServiceResult<FileDownload>.NotFound(localizer["Verification.FileUnavailable"], "Verification.FileUnavailable")
            : ServiceResult<FileDownload>.Ok(download with { FileName = FileNameFor(snapshot.Serial, extension) });
    }

    // The institute's prefix, once. An award's serial already carries it ("AIAETAR-QLE-2026-0001") and the older
    // numbering does not ("QLF-004-2026-00001"), so the prefix is added only when the serial lacks it: otherwise the
    // visitor downloads "AIAETAR-AIAETAR-QLE-2026-0001.pdf".
    public static string FileNameFor(string? serial, string extension) =>
        (serial is not null && serial.StartsWith("AIAETAR-", StringComparison.OrdinalIgnoreCase) ? serial : $"AIAETAR-{serial}") + $".{extension}";

    // Cached per code; the certificate service and the PDF job clear the entry whenever what it shows changes.
    private async Task<VerificationSnapshot?> GetSnapshotAsync(string code)
    {
        var key = VerificationCacheKeys.Code(code);
        if (settings.Value.CacheSeconds > 0 && await cache.GetStringAsync(key) is { } cached)
            return JsonSerializer.Deserialize<VerificationSnapshot>(cached);

        var certificate = await unitOfWork.Repository<Certificate, Guid>().GetByIdWithSpecAsync(CertificateWithSpecs.ByVerifyCode(code));
        if (certificate is null)
            return null;

        var snapshot = ToSnapshot(certificate);
        if (settings.Value.CacheSeconds > 0)
        {
            await cache.SetStringAsync(key, JsonSerializer.Serialize(snapshot),
                new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(settings.Value.CacheSeconds) });
        }

        return snapshot;
    }

    private static VerificationSnapshot ToSnapshot(Certificate c)
    {
        var shown = c.Shown();
        var template = c.Template!;
        var cohort = c.Enrollment?.Cohort;
        var facility = cohort?.Type == CohortType.Contract;
        return new VerificationSnapshot(
            c.Id, c.VerifyCode!, c.Serial!, c.Status.ToString(),
            shown.HolderName, shown.HolderNameAr,
            shown.ProgramTitle ?? template.Name, shown.ProgramTitleAr ?? (shown.ProgramTitle is null ? template.NameAr : null),
            facility ? cohort!.FacilityName : null, facility ? cohort!.FacilityNameAr : null,
            c.IssuedAt, c.ExpiresAt, c.SuspendedAt, c.RevokedAt, c.CurrentVersion,
            shown.State == CertificateVersionState.Approved ? shown.PdfFileId : null,
            shown.State == CertificateVersionState.Approved ? shown.PreviewFileId : null,
            shown.State == CertificateVersionState.Approved ? shown.PdfEnFileId : null);
    }

    private VerificationResult StatusOf(VerificationSnapshot s) => s.Status switch
    {
        nameof(CertificateStatus.Revoked) => VerificationResult.Revoked,
        nameof(CertificateStatus.Suspended) => VerificationResult.Suspended,
        nameof(CertificateStatus.Issued) when s.ExpiresAt is { } expires && expires <= Now => VerificationResult.Expired,
        nameof(CertificateStatus.Issued) => VerificationResult.Valid,
        _ => VerificationResult.NotFound,
    };

    // The scope's table: what each status shows and hides.
    private VerificationResultDto ToResult(VerificationResult result, VerificationSnapshot? s, EffectiveSettings system)
    {
        if (s is null || result == VerificationResult.NotFound)
            return new VerificationResultDto { Status = nameof(VerificationResult.NotFound) };

        var verifyUrl = system.VerifyUrl(s.VerifyCode);
        var certificate = new VerifiedCertificateDto
        {
            VerifyCode = s.VerifyCode,
            Serial = s.Serial,
            HolderName = LocalizedText.Pick(s.HolderName, s.HolderNameAr),
            Title = LocalizedText.Pick(s.Title, s.TitleAr),
            FacilityName = s.FacilityName is null ? null : LocalizedText.Pick(s.FacilityName, s.FacilityNameAr),
            Version = s.Version,
            VerifyUrl = verifyUrl,
        };

        switch (result)
        {
            case VerificationResult.Valid or VerificationResult.Expired:
                certificate.IssuedAt = s.IssuedAt;
                certificate.ExpiresAt = s.ExpiresAt;
                certificate.PdfUrl = s.PdfFileId is null ? null : $"{urls.Value.Api.TrimEnd('/')}{ApiBase}/{s.VerifyCode}/pdf";
                certificate.PdfEnUrl = s.PdfEnFileId is null ? null : $"{urls.Value.Api.TrimEnd('/')}{ApiBase}/{s.VerifyCode}/pdf?lang=en";
                certificate.PreviewUrl = s.PreviewFileId is null ? null : $"{urls.Value.Api.TrimEnd('/')}{ApiBase}/{s.VerifyCode}/preview";
                if (result == VerificationResult.Valid)
                    certificate.LinkedInUrl = LinkedInUrl(s, verifyUrl);
                break;
            case VerificationResult.Suspended:
                certificate.SuspendedAt = s.SuspendedAt;
                break;
            case VerificationResult.Revoked:
                certificate.RevokedAt = s.RevokedAt; // the reason stays internal
                break;
            case VerificationResult.OlderVersion:
                break; // only the link to the current version
        }

        return new VerificationResultDto { Status = result.ToString(), Certificate = certificate };
    }

    // LinkedIn's "Add to profile" form, prefilled (always in English: LinkedIn profiles are read internationally).
    private static string LinkedInUrl(VerificationSnapshot s, string verifyUrl)
    {
        var query = new Dictionary<string, string?>
        {
            ["startTask"] = "CERTIFICATION_NAME",
            ["name"] = s.Title,
            ["organizationName"] = CertificateHtmlBuilder.InstituteNameEn,
            ["issueYear"] = s.IssuedAt?.Year.ToString(CultureInfo.InvariantCulture),
            ["issueMonth"] = s.IssuedAt?.Month.ToString(CultureInfo.InvariantCulture),
            ["expirationYear"] = s.ExpiresAt?.Year.ToString(CultureInfo.InvariantCulture),
            ["expirationMonth"] = s.ExpiresAt?.Month.ToString(CultureInfo.InvariantCulture),
            ["certUrl"] = verifyUrl,
            ["certId"] = s.Serial,
        };
        return "https://www.linkedin.com/profile/add?" + string.Join('&', query
            .Where(p => p.Value is not null)
            .Select(p => $"{p.Key}={Uri.EscapeDataString(p.Value!)}"));
    }

    // Typed codes forgive the confusable letters Crockford Base32 leaves out: O → 0, I and L → 1.
    private static string? NormalizeCode(string code)
    {
        var cleaned = new string(code.Where(c => c is not ('-' or ' ')).Select(c => char.ToUpperInvariant(c) switch
        {
            'O' => '0',
            'I' or 'L' => '1',
            var other => other,
        }).ToArray());
        return cleaned.Length == 10 && cleaned.All(CodeAlphabet.Contains) ? cleaned : null;
    }

    // Scope: after FailuresBeforeChallenge failed checks from one IP within the window, a human check is required.
    private async Task<(string Message, string Code, int Status)?> ChallengeAsync(VerificationContext context)
    {
        if (!turnstile.IsEnabled || context.IpAddress is null)
            return null;

        var key = FailuresKey(context.IpAddress);
        var failures = await ReadFailuresAsync(key);
        if (failures is null || failures.Count < settings.Value.FailuresBeforeChallenge)
            return null;

        if (string.IsNullOrWhiteSpace(context.ChallengeToken))
            return (localizer["Verification.ChallengeRequired"], "Verification.ChallengeRequired", 428);

        if (!await turnstile.VerifyAsync(context.ChallengeToken, context.IpAddress))
        {
            logger.LogWarning("Verification human check failed");
            return (localizer["Verification.ChallengeFailed"], "Verification.ChallengeFailed", 400);
        }

        await cache.RemoveAsync(key); // a person passed the check: start counting again
        return null;
    }

    private async Task RecordAsync(VerificationMethod method, VerificationResult result, Guid? certificateId, string? query, bool nameMismatch,
        VerificationContext context)
    {
        await unitOfWork.Repository<VerificationAttempt, Guid>().AddAsync(new VerificationAttempt
        {
            Method = method,
            Result = result,
            CertificateId = certificateId,
            Query = query,
            NameMismatch = nameMismatch,
            IpMasked = IpMasker.Mask(context.IpAddress),
            UserAgent = context.UserAgent is { Length: > 0 } agent ? agent[..Math.Min(agent.Length, 200)] : null,
            At = Now,
        });
        await unitOfWork.SaveChangesAsync();

        if (result == VerificationResult.NotFound && context.IpAddress is not null)
            await CountFailureAsync(FailuresKey(context.IpAddress));
    }

    // Approximate under races (read, then write), which is fine for a threshold that only triggers a human check.
    private async Task CountFailureAsync(string key)
    {
        var now = Now;
        var current = await ReadFailuresAsync(key);
        var next = current is null || current.ExpiresAt <= now
            ? new FailureWindow(1, now.AddMinutes(settings.Value.FailureWindowMinutes))
            : current with { Count = current.Count + 1 };
        await cache.SetStringAsync(key, JsonSerializer.Serialize(next), new DistributedCacheEntryOptions { AbsoluteExpiration = next.ExpiresAt });
    }

    private async Task<FailureWindow?> ReadFailuresAsync(string key)
    {
        var window = await cache.GetStringAsync(key) is { } raw ? JsonSerializer.Deserialize<FailureWindow>(raw) : null;
        return window is not null && window.ExpiresAt > Now ? window : null;
    }

    // Keyed by a hash of the IP, so the cache never holds the address itself.
    private static string FailuresKey(string ip) =>
        VerificationCacheKeys.Failures(Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(ip)))[..32]);

    private static string? Truncate(string? value) => value is null ? null : value.Trim()[..Math.Min(value.Trim().Length, 64)];

    private static VerificationReportDetailsDto ToDetails(VerificationReport r) => new()
    {
        Id = r.Id,
        Name = r.Name,
        Organization = r.Organization,
        Email = r.Email,
        Note = r.Note,
        TriedValue = r.TriedValue,
        FileId = r.FileId,
        Status = r.Status.ToString(),
        ReviewedById = r.ReviewedById,
        ReviewedAt = r.ReviewedAt,
        ReviewNote = r.ReviewNote,
        CreatedAt = r.CreatedAt,
    };

    private ServiceResult<VerificationReportDetailsDto> ReportNotFound(Guid id)
    {
        logger.LogWarning("Verification report {ReportId} not found", id);
        return ServiceResult<VerificationReportDetailsDto>.NotFound(localizer["Verification.ReportNotFound"], "Verification.ReportNotFound");
    }

    private sealed record FailureWindow(int Count, DateTime ExpiresAt);
}
