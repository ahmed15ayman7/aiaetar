using System.Security.Cryptography;

using Microsoft.Extensions.DependencyInjection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Repository.Specifications.FacilitySpecifications;
using Aiaetar.Repository.Specifications.IdentitySpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.PeopleSpecifications;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Repository.Specifications.VerificationSpecifications;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Settings;
using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Services.CertificateService.Dtos;
using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.PermissionService;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.StepUpService;
using Aiaetar.Services.Services.VerificationService;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Services.IntegrationService.Webhooks;

namespace Aiaetar.Services.Services.CertificateService;

public class CertificateService(
    IUnitOfWork unitOfWork,
    IStepUpService stepUp,
    [FromKeyedServices(DataEnvironment.DataCache)] IDistributedCache cache,
    INotificationService notifications,
    IInAppNotificationService inApp,
    TimeProvider timeProvider,
    IOptions<UrlSettings> urls,
    IStringLocalizer<SharedResource> localizer,
    IWebhookOutbox webhooks,
    ICertificatePdfService pdfs,
    ILogger<CertificateService> logger) : ICertificateService
{
    public const int MaxBulk = 200;
    public const int MaxExport = 10_000;

    // Crockford Base32: no I, L, O or U, so a code read aloud or typed from paper can't be confused.
    private const string VerifyAlphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    private const int VerifyCodeLength = 10;

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<IReadOnlyList<CertificateTemplateDto>>> GetTemplatesAsync()
    {
        var templates = await unitOfWork.Repository<CertificateTemplate, Guid>().ListAllWithSpecAsync(new CertificateTemplateWithSpecs());
        return ServiceResult<IReadOnlyList<CertificateTemplateDto>>.Ok(templates.Select(t => t.ToDto()).ToList());
    }

    public async Task<ServiceResult<PaginatedResultDto<CertificateProfileDto>>> GetAllAsync(CertificateQueryDto query)
    {
        var now = Now;
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var spec = new CertificateWithSpecs(BuildFilter(query, now), paging);
        return await PageAsync(spec, paging, now);
    }

    public async Task<ServiceResult<FileDownload>> ExportAsync(Guid callerId, ExportCertificatesDto dto)
    {
        logger.LogInformation("User {CallerId} exporting the certificate register", callerId);
        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return ServiceResult<FileDownload>.Fail(verified.Message!, verified.ErrorCode!, verified.StatusCode);

        var now = Now;
        var filter = BuildFilter(dto, now);
        var repo = unitOfWork.Repository<Certificate, Guid>();
        var total = await repo.CountWithSpecAsync(new CertificateWithSpecs(filter, new PaginationSpecification()));
        if (total > MaxExport)
        {
            logger.LogWarning("Export of {Total} certificates refused, over {Max}", total, MaxExport);
            return ServiceResult<FileDownload>.Fail(localizer["Certificates.ExportTooLarge", MaxExport], "Certificates.ExportTooLarge");
        }

        var rows = (await repo.ListAllWithSpecAsync(CertificateWithSpecs.Export(filter, MaxExport))).Select(c => c.ToProfileDto(now)).ToList();
        string Day(DateTime? at) => at is null ? string.Empty : CairoTime.FromUtc(at.Value).ToString("yyyy-MM-dd");
        var sheet = new List<string[]>
        {
            new[] { "Export.Serial", "Export.Holder", "Export.Template", "Export.Program", "Export.Status", "Export.Version", "Export.IssuedAt", "Export.ExpiresAt" }
                .Select(k => localizer[k].Value).ToArray(),
        };
        sheet.AddRange(rows.Select(c => new[]
        {
            c.Serial ?? string.Empty, c.HolderName, $"{c.TemplateCode} · {c.TemplateName}", c.ProgramTitle ?? string.Empty,
            localizer[$"CertificateStatus.{c.Status}"].Value, $"v{c.CurrentVersion}", Day(c.IssuedAt), Day(c.ExpiresAt),
        }));

        // Scope: every export is recorded in the audit log, with what was exported.
        await unitOfWork.Repository<AuditEntry, Guid>().AddAsync(new AuditEntry
        {
            Action = "Exported",
            Entity = nameof(Certificate),
            ActorId = callerId,
            Changes = new()
            {
                ["rows"] = [null, rows.Count.ToString()],
                ["filter"] = [null, $"status={dto.Status};template={dto.TemplateCode};search={dto.Search}"],
            },
        });
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<FileDownload>.Ok(new FileDownload(new MemoryStream(ExcelSheet.Write("Certificates", sheet)), ExcelSheet.ContentType, $"certificates-{now:yyyyMMdd-HHmm}.xlsx"));
    }

    public async Task<ServiceResult<PaginatedResultDto<CertificateProfileDto>>> GetApprovalQueueAsync(int pageIndex, int pageSize)
    {
        var paging = new PaginationSpecification { PageIndex = pageIndex, PageSize = pageSize };
        return await PageAsync(CertificateWithSpecs.ApprovalQueue(paging), paging, Now);
    }

    public async Task<ServiceResult<CertificateStatsDto>> GetStatsAsync()
    {
        var today = CairoTime.FromUtc(Now);
        var lastYearStart = CairoTime.ToUtc(new DateTime(today.Year - 1, 1, 1));
        var monthStart = CairoTime.ToUtc(new DateTime(today.Year, today.Month, 1));
        var stats = new CertificateStatsDto
        {
            ByStatus = (await unitOfWork.CountCertificatesByStatusAsync()).ToDictionary(x => x.Key.ToString(), x => x.Value),
            VerificationsThisMonth = await unitOfWork.Repository<VerificationAttempt, Guid>()
                .CountWithSpecAsync(new VerificationAttemptWithSpecs(new VerificationAttemptFilter(null, null, monthStart, null))),
        };
        foreach (var at in (await unitOfWork.ListCertificateIssueTimesAsync(lastYearStart)).Select(CairoTime.FromUtc))
        {
            (at.Year == today.Year ? stats.IssuedThisYear : stats.IssuedLastYear)[at.Month - 1]++;
            if (at.Date == today.Date) stats.IssuedToday++;
        }
        return ServiceResult<CertificateStatsDto>.Ok(stats);
    }

    public async Task<ServiceResult<CertificateDetailsDto>> GetDetailsAsync(Guid id)
    {
        var certificate = await LoadAsync(id);
        return certificate is null ? NotFound(id) : Ok(certificate);
    }

    public async Task<ServiceResult<CertificateDetailsDto>> CreateDraftAsync(Guid callerId, CreateCertificateDraftDto dto)
    {
        logger.LogInformation("User {CallerId} drafting a {TemplateCode} certificate for holder {HolderId}", callerId, dto.TemplateCode, dto.FacilityId ?? dto.PersonId);
        var template = await unitOfWork.Repository<CertificateTemplate, Guid>()
            .GetByIdWithSpecAsync(new CertificateTemplateWithSpecs(dto.TemplateCode.ToUpperInvariant()));
        if (template is null || !template.IsActive)
            return Fail(localizer["Certificates.TemplateUnavailable"], "Certificates.TemplateUnavailable", 400);

        var facilityHolder = dto.FacilityId is not null;
        var holderAllowed = template.HolderKind switch
        {
            TemplateHolderKind.Person => !facilityHolder,
            TemplateHolderKind.Facility => facilityHolder,
            _ => true,
        };
        if (!holderAllowed)
            return Fail(localizer["Certificates.HolderKindMismatch"], "Certificates.HolderKindMismatch", 400);

        if (FieldErrors(template, dto.Fields) is { } fieldError)
            return fieldError;

        Person? person = null;
        Facility? facility = null;
        Enrollment? enrollment = null;
        if (dto.FacilityId is { } facilityId)
        {
            facility = await unitOfWork.Repository<Facility, Guid>().GetByIdWithSpecAsync(new FacilityWithSpecs(facilityId));
            if (facility is null)
                return Fail(localizer["Facilities.NotFound"], "Facilities.NotFound", 404);
            if (!facility.IsActive)
                return Fail(localizer["Certificates.FacilityInactive"], "Certificates.FacilityInactive", 400);
        }
        else
        {
            person = await unitOfWork.Repository<Person, Guid>().GetByIdWithSpecAsync(new PersonWithSpecs(dto.PersonId!.Value));
            if (person is null)
                return Fail(localizer["People.NotFound"], "People.NotFound", 404);

            var (loaded, enrollmentError) = await LoadEligibleEnrollmentAsync(template, person.Id, dto.EnrollmentId);
            if (enrollmentError is not null)
                return enrollmentError;
            enrollment = loaded;

            if (enrollment is not null
                && await unitOfWork.Repository<Certificate, Guid>().GetByIdWithSpecAsync(CertificateWithSpecs.ForEnrollmentAndTemplate(enrollment.Id, template.Id)) is { } existing)
            {
                logger.LogWarning("A {TemplateCode} certificate already exists for enrollment {EnrollmentId}", template.TypeCode, enrollment.Id);
                var duplicate = Fail(localizer["Certificates.AlreadyExists"], "Certificates.AlreadyExists", 409);
                duplicate.Data = (await LoadAsync(existing.Id))!.ToDetailsDto(Now, urls.Value);
                return duplicate;
            }
        }

        var printed = dto.VerifyCode is { Length: > 0 } code ? code.Trim().ToUpperInvariant() : null;
        if (printed is not null && await unitOfWork.Repository<Certificate, Guid>().CountWithSpecAsync(CertificateWithSpecs.HoldingVerifyCode(printed)) > 0)
            return Fail(localizer["Certificates.CodeTaken"], "Certificates.CodeTaken", 409);
        if (!await pdfs.CanSignAsync(dto.SourceFileId, dto.SourceFileArId))
            return Fail(localizer["Certificates.FileUnusable"], "Certificates.FileUnusable", 400);

        var now = Now;
        var certificate = new Certificate
        {
            VerifyCode = printed ?? NewVerifyCode(),
            TemplateId = template.Id,
            PersonId = person?.Id,
            FacilityId = facility?.Id,
            EnrollmentId = enrollment?.Id,
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        var version = facility is not null
            ? Snapshot(facility, dto.Fields, dto.EligibilityConfirmed, callerId, now)
            : Snapshot(person!, enrollment, dto.Fields, dto.EligibilityConfirmed, callerId, now);
        version.Number = 1;
        version.SourceFileId = dto.SourceFileId;
        version.SourceFileArId = dto.SourceFileArId;
        certificate.Versions.Add(version);
        certificate.Events.Add(Event(CertificateEventType.Drafted, callerId, now, 1, note: AttestationNote(template, dto.Fields)));

        await unitOfWork.Repository<Certificate, Guid>().AddAsync(certificate);
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<CertificateDetailsDto>.Created((await LoadAsync(certificate.Id))!.ToDetailsDto(now, urls.Value), localizer["Certificates.Drafted"]);
    }

    public async Task<ServiceResult<CertificateDetailsDto>> UpdateDraftAsync(Guid callerId, Guid id, UpdateCertificateDraftDto dto)
    {
        logger.LogInformation("User {CallerId} editing certificate draft {CertificateId}", callerId, id);
        var certificate = await LoadAsync(id);
        if (certificate is null)
            return NotFound(id);

        var version = certificate.Latest();
        if (certificate.Status != CertificateStatus.Draft || version.State is not (CertificateVersionState.Draft or CertificateVersionState.Returned))
            return Fail(localizer["Certificates.NotEditable"], "Certificates.NotEditable", 409);

        if (FieldErrors(certificate.Template!, dto.Fields) is { } fieldError)
            return fieldError;

        Enrollment? enrollment = null;
        if (certificate.PersonId is { } personId)
        {
            var (loaded, enrollmentError) = await LoadEligibleEnrollmentAsync(certificate.Template!, personId, certificate.EnrollmentId);
            if (enrollmentError is not null)
                return enrollmentError;
            enrollment = loaded;
        }

        // A fresh snapshot: the draft follows corrections to the holder or program until it's approved.
        var now = Now;
        var fresh = certificate.Facility is not null
            ? Snapshot(certificate.Facility, dto.Fields, dto.EligibilityConfirmed, callerId, now)
            : Snapshot(certificate.Person!, enrollment, dto.Fields, dto.EligibilityConfirmed, callerId, now);
        version.HolderName = fresh.HolderName;
        version.HolderNameAr = fresh.HolderNameAr;
        version.ProgramTitle = fresh.ProgramTitle;
        version.ProgramTitleAr = fresh.ProgramTitleAr;
        version.Hours = fresh.Hours;
        version.StartDate = fresh.StartDate;
        version.EndDate = fresh.EndDate;
        version.Fields = fresh.Fields;
        version.Warnings = fresh.Warnings;
        version.EligibilityConfirmed = dto.EligibilityConfirmed;
        version.PreparedById = callerId;
        version.PreparedAt = now;
        version.UpdatedAt = now;
        certificate.Events.Add(Event(CertificateEventType.Edited, callerId, now, version.Number, note: AttestationNote(certificate.Template!, dto.Fields)));
        return await SaveAsync(certificate, localizer["Certificates.Updated"]);
    }

    public async Task<ServiceResult<CertificateDetailsDto>> SetFilesAsync(Guid callerId, Guid id, CertificateFilesDto dto)
    {
        logger.LogInformation("User {CallerId} putting the ready files on certificate draft {CertificateId}", callerId, id);
        var certificate = await LoadAsync(id);
        if (certificate is null)
            return NotFound(id);

        var version = certificate.Latest();
        if (certificate.Status != CertificateStatus.Draft || version.State is not (CertificateVersionState.Draft or CertificateVersionState.Returned))
            return Fail(localizer["Certificates.NotEditable"], "Certificates.NotEditable", 409);
        if (!await pdfs.CanSignAsync(dto.SourceFileId, dto.SourceFileArId))
            return Fail(localizer["Certificates.FileUnusable"], "Certificates.FileUnusable", 400);

        var now = Now;
        version.SourceFileId = dto.SourceFileId ?? version.SourceFileId;
        version.SourceFileArId = dto.SourceFileArId ?? version.SourceFileArId;
        // Whoever chose the file prepared this version, so they are not the one who approves it.
        version.PreparedById = callerId;
        version.PreparedAt = now;
        version.UpdatedAt = now;
        certificate.Events.Add(Event(CertificateEventType.Edited, callerId, now, version.Number, note: "Ready certificate file uploaded."));
        return await SaveAsync(certificate, localizer["Certificates.Updated"]);
    }

    public async Task<ServiceResult<CertificateDetailsDto>> SubmitAsync(Guid callerId, Guid id)
    {
        logger.LogInformation("User {CallerId} submitting certificate {CertificateId} for approval", callerId, id);
        var certificate = await LoadAsync(id);
        if (certificate is null)
            return NotFound(id);

        var version = certificate.Latest();
        if (version.State is not (CertificateVersionState.Draft or CertificateVersionState.Returned))
            return Fail(localizer["Certificates.NotEditable"], "Certificates.NotEditable", 409);

        if (!version.EligibilityConfirmed)
            return Fail(localizer["Certificates.EligibilityNotConfirmed"], "Certificates.EligibilityNotConfirmed", 400);

        var now = Now;
        version.State = CertificateVersionState.PendingApproval;
        version.SubmittedAt = now;
        version.ReturnReason = null;
        version.UpdatedAt = now;
        certificate.Events.Add(Event(CertificateEventType.Submitted, callerId, now, version.Number));

        // The approvers hear about it inside the system (scope); the preparer is not told about their own action.
        await inApp.QueueAsync(InAppNotificationEvents.CertificateSubmitted(certificate, version, callerId));
        return await SaveAsync(certificate, localizer["Certificates.Submitted"]);
    }

    public async Task<ServiceResult<CertificateDetailsDto>> ApproveAsync(Guid callerId, Guid id, ApproveCertificateDto dto)
    {
        logger.LogInformation("User {CallerId} approving certificate {CertificateId}", callerId, id);
        var certificate = await LoadAsync(id);
        if (certificate is null)
            return NotFound(id);

        if (ApprovalBlocker(certificate, callerId, await IsTopRoleAsync(callerId)) is { } blocker)
            return Fail(localizer[blocker], blocker, blocker == "Certificates.SelfApproval" ? 403 : 409);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<CertificateDetailsDto>();

        var onBehalfOf = await OnBehalfOfAsync(callerId);
        var now = Now;

        // The serial counter and the certificate commit together; a failed save gives the number back.
        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            await ApproveOneAsync(certificate, callerId, onBehalfOf, now);
            certificate.RowVersion = Guid.NewGuid().ToByteArray();
            await unitOfWork.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            await transaction.RollbackAsync();
            return Fail(localizer["Common.ChangedConcurrently"], "Common.ChangedConcurrently", 409);
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        // After the commit, outside the transaction: a cache hiccup must not look like a failed approval.
        await ForgetVerificationAsync(certificate);
        logger.LogInformation("Certificate {CertificateId} approved as {Serial} v{Version}", id, certificate.Serial, certificate.CurrentVersion);
        return Ok(certificate, localizer["Certificates.Approved", certificate.Serial!]);
    }

    public async Task<ServiceResult<CertificateDetailsDto>> ReturnAsync(Guid callerId, Guid id, ReturnCertificateDto dto)
    {
        logger.LogInformation("User {CallerId} returning certificate {CertificateId}", callerId, id);
        var certificate = await LoadAsync(id);
        if (certificate is null)
            return NotFound(id);

        var pending = certificate.Pending();
        if (pending is null)
            return Fail(localizer["Certificates.NothingPending"], "Certificates.NothingPending", 409);

        var now = Now;
        pending.State = CertificateVersionState.Returned;
        pending.ReturnReason = dto.Reason.Trim();
        pending.DecidedById = callerId;
        pending.DecidedAt = now;
        pending.UpdatedAt = now;
        certificate.Events.Add(Event(CertificateEventType.Returned, callerId, now, pending.Number, note: pending.ReturnReason));

        // The preparer sees it as "مرتجعة" in their list, and the bell tells them now (scope: in-system only, no email).
        await inApp.QueueAsync(InAppNotificationEvents.CertificateReturned(certificate, pending));
        return await SaveAsync(certificate, localizer["Certificates.Returned"]);
    }

    public async Task<ServiceResult<BulkApproveResultDto>> PreviewBulkApproveAsync(Guid callerId, BulkApprovePreviewDto dto)
    {
        var certificates = await LoadManyAsync(dto.CertificateIds);
        return ServiceResult<BulkApproveResultDto>.Ok(Classify(dto.CertificateIds, certificates, callerId, preview: true, await IsTopRoleAsync(callerId)));
    }

    public async Task<ServiceResult<BulkApproveResultDto>> BulkApproveAsync(Guid callerId, BulkApproveDto dto)
    {
        logger.LogInformation("User {CallerId} bulk-approving {Count} certificates", callerId, dto.CertificateIds.Count);
        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<BulkApproveResultDto>();

        var certificates = await LoadManyAsync(dto.CertificateIds);
        var result = Classify(dto.CertificateIds, certificates, callerId, preview: false, await IsTopRoleAsync(callerId));
        var onBehalfOf = await OnBehalfOfAsync(callerId);
        var now = Now;

        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            foreach (var item in result.Items.Where(i => i.ReasonCode is null))
            {
                var certificate = certificates[item.CertificateId];
                await ApproveOneAsync(certificate, callerId, onBehalfOf, now);
                certificate.RowVersion = Guid.NewGuid().ToByteArray();
            }

            await unitOfWork.SaveChangesAsync(); // all approved, or none
            await transaction.CommitAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            await transaction.RollbackAsync();
            return ServiceResult<BulkApproveResultDto>.Conflict(localizer["Common.ChangedConcurrently"], "Common.ChangedConcurrently");
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        foreach (var item in result.Items.Where(x => x.ReasonCode is null))
            await ForgetVerificationAsync(certificates[item.CertificateId]);

        var items = result.Items.Select(i => i.ReasonCode is null
            ? new BulkApproveItemDto { CertificateId = i.CertificateId, Outcome = "Approved", Serial = certificates[i.CertificateId].Serial, Warnings = i.Warnings }
            : i).ToList();
        logger.LogInformation("Bulk approval by {CallerId}: {Approved} approved, {Skipped} skipped", callerId, result.ApprovedCount, result.SkippedCount);
        return ServiceResult<BulkApproveResultDto>.Ok(
            new BulkApproveResultDto { ApprovedCount = result.ApprovedCount, SkippedCount = result.SkippedCount, Templates = result.Templates, Items = items },
            localizer["Certificates.BulkApproved", result.ApprovedCount]);
    }

    public async Task<ServiceResult<CertificateDetailsDto>> RequestCorrectionAsync(Guid callerId, Guid id, CorrectionDto dto)
    {
        logger.LogInformation("User {CallerId} drafting a correction of certificate {CertificateId}", callerId, id);
        var certificate = await LoadAsync(id);
        if (certificate is null)
            return NotFound(id);

        if (certificate.Status is not (CertificateStatus.Issued or CertificateStatus.Suspended))
            return Fail(localizer["Certificates.NotIssued"], "Certificates.NotIssued", 409);

        if (dto.Fields is not null && FieldErrors(certificate.Template!, dto.Fields) is { } fieldError)
            return fieldError;

        // The supporting document must be an uploaded document, not a receipt or a certificate PDF.
        var document = await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(dto.SupportingDocumentFileId!.Value);
        if (document is not { Bucket: FileBucket.Documents })
            return Fail(localizer["Certificates.SupportingDocumentNotFound"], "Certificates.SupportingDocumentNotFound", 400);

        var latest = certificate.Latest();
        if (latest.State == CertificateVersionState.PendingApproval)
            return Fail(localizer["Certificates.CorrectionPending"], "Certificates.CorrectionPending", 409);

        // A returned correction is reworked in place; otherwise a new version starts from the current one.
        var now = Now;
        var basis = certificate.Shown();

        // The old file still says what is being corrected, so every language it was uploaded in needs its new one.
        if ((basis.SourceFileId is not null && dto.SourceFileId is null) || (basis.SourceFileArId is not null && dto.SourceFileArId is null))
            return Fail(localizer["Certificates.CorrectedFileRequired"], "Certificates.CorrectedFileRequired", 400);
        if (!await pdfs.CanSignAsync(dto.SourceFileId, dto.SourceFileArId))
            return Fail(localizer["Certificates.FileUnusable"], "Certificates.FileUnusable", 400);

        var version = latest.State == CertificateVersionState.Returned && latest.Number > 1
            ? latest
            : new CertificateVersion { Number = latest.Number + 1, HolderName = basis.HolderName, CreatedAt = now };

        version.HolderName = dto.HolderName?.Trim() ?? basis.HolderName;
        version.HolderNameAr = dto.HolderNameAr?.Trim() ?? basis.HolderNameAr;
        version.ProgramTitle = dto.ProgramTitle?.Trim() ?? basis.ProgramTitle;
        version.ProgramTitleAr = dto.ProgramTitleAr?.Trim() ?? basis.ProgramTitleAr;
        version.Hours = dto.Hours ?? basis.Hours;
        version.StartDate = dto.StartDate ?? basis.StartDate;
        version.EndDate = dto.EndDate ?? basis.EndDate;
        version.Fields = dto.Fields ?? new Dictionary<string, string>(basis.Fields);
        version.Warnings = [];
        version.EligibilityConfirmed = true;
        version.CorrectionReason = dto.Reason.Trim();
        version.SupportingDocumentRef = string.IsNullOrWhiteSpace(dto.SupportingDocumentRef) ? null : dto.SupportingDocumentRef.Trim();
        version.SupportingDocumentFileId = document.Id;
        version.SourceFileId = dto.SourceFileId;
        version.SourceFileArId = dto.SourceFileArId;
        version.PreparedById = callerId;
        version.PreparedAt = now;

        // CERT-F06: a correction goes to approval at once, with its reason and supporting document.
        version.State = CertificateVersionState.PendingApproval;
        version.SubmittedAt = now;
        version.ReturnReason = null;
        version.DecidedById = null;
        version.DecidedAt = null;
        version.UpdatedAt = now;
        if (!certificate.Versions.Contains(version))
            certificate.Versions.Add(version);

        certificate.Events.Add(Event(CertificateEventType.CorrectionDrafted, callerId, now, version.Number, note: version.CorrectionReason));
        return await SaveAsync(certificate, localizer["Certificates.CorrectionSubmitted"]);
    }

    public async Task<ServiceResult<CertificateDetailsDto>> SuspendAsync(Guid callerId, Guid id, SuspendCertificateDto dto)
    {
        logger.LogInformation("User {CallerId} suspending certificate {CertificateId}", callerId, id);
        var certificate = await LoadAsync(id);
        if (certificate is null)
            return NotFound(id);

        if (certificate.Status != CertificateStatus.Issued)
            return Fail(localizer["Certificates.NotIssued"], "Certificates.NotIssued", 409);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<CertificateDetailsDto>();

        var now = Now;
        var reason = Enum.Parse<SuspensionReason>(dto.Reason, true);
        certificate.Status = CertificateStatus.Suspended;
        certificate.SuspensionReason = reason;
        certificate.SuspendedAt = now;
        certificate.Events.Add(Event(CertificateEventType.Suspended, callerId, now, certificate.CurrentVersion, reason.ToString(), dto.Note.Trim()));
        return await SaveAsync(certificate, localizer["Certificates.Suspended"]);
    }

    public async Task<ServiceResult<CertificateDetailsDto>> ReinstateAsync(Guid callerId, Guid id, ReinstateCertificateDto dto)
    {
        logger.LogInformation("User {CallerId} reinstating certificate {CertificateId}", callerId, id);
        var certificate = await LoadAsync(id);
        if (certificate is null)
            return NotFound(id);

        if (certificate.Status != CertificateStatus.Suspended)
            return Fail(localizer["Certificates.NotSuspended"], "Certificates.NotSuspended", 409);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<CertificateDetailsDto>();

        var now = Now;
        certificate.Status = CertificateStatus.Issued;
        certificate.SuspensionReason = null;
        certificate.SuspendedAt = null;
        certificate.Events.Add(Event(CertificateEventType.Reinstated, callerId, now, certificate.CurrentVersion, note: dto.Note.Trim()));
        return await SaveAsync(certificate, localizer["Certificates.Reinstated"]);
    }

    public async Task<ServiceResult<CertificateDetailsDto>> RevokeAsync(Guid callerId, Guid id, RevokeCertificateDto dto)
    {
        logger.LogInformation("User {CallerId} revoking certificate {CertificateId}", callerId, id);
        var certificate = await LoadAsync(id);
        if (certificate is null)
            return NotFound(id);

        if (certificate.Status is not (CertificateStatus.Issued or CertificateStatus.Suspended))
            return Fail(localizer["Certificates.NotIssued"], "Certificates.NotIssued", 409);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<CertificateDetailsDto>();

        var now = Now;
        var reason = Enum.Parse<RevocationReason>(dto.Reason, true);
        certificate.Status = CertificateStatus.Revoked;
        certificate.RevocationReason = reason;
        certificate.RevokedAt = now;

        // A correction still waiting dies with the certificate.
        if (certificate.Pending() is { } pending)
        {
            pending.State = CertificateVersionState.Returned;
            pending.ReturnReason = "Certificate revoked";
            pending.UpdatedAt = now;
        }

        certificate.Events.Add(Event(CertificateEventType.Revoked, callerId, now, certificate.CurrentVersion, reason.ToString(), dto.Note.Trim()));

        // Revocation is final and direct (no approval); scope: the CEO hears about every one (saved together with it).
        await notifications.QueueSecurityNoticeAsync(SecurityEvent.CertificateRevoked, certificate.Serial!, callerId, affectedUserId: null);
        await webhooks.EnqueueAsync(WebhookEvents.CertificateRevoked, new
        {
            serial = certificate.Serial,
            reason = reason.ToString(),
            revokedAt = now,
        }, now);
        var result = await SaveAsync(certificate, localizer["Certificates.Revoked"]);
        if (result.Success)
            logger.LogWarning("Certificate {Serial} revoked by {CallerId}: {Reason}", certificate.Serial, callerId, reason);
        return result;
    }

    // The serial a certificate is issued under. Every template keeps the institute's own shape
    // ({TypeCode}-{Number}-{Year}-{5 digits}); the award (QLE) prints the shape his document carries:
    // AIAETAR-QLE-{Year}-{4 digits}. The sequence itself comes from the same atomic counter either way.
    public static string SerialFor(CertificateTemplate template, int year, int next) =>
        template.TypeCode == AwardCertificateHtmlBuilder.TemplateCode
            ? $"AIAETAR-{template.TypeCode}-{year}-{next:0000}"
            : $"{template.Code}-{year}-{next:00000}";

    public static string NewVerifyCode() => RandomNumberGenerator.GetString(VerifyAlphabet, VerifyCodeLength);

    // Applies an approval to a loaded, tracked certificate. Callers hold a transaction around it and save.
    private async Task ApproveOneAsync(Certificate certificate, Guid approverId, Guid? onBehalfOf, DateTime now)
    {
        var pending = certificate.Pending()!;

        if (certificate.Serial is null)
        {
            var template = certificate.Template!;
            var next = await unitOfWork.NextCertificateSerialAsync(template.Code, now.Year);
            certificate.Serial = SerialFor(template, now.Year, next);
            certificate.VerifyCode ??= NewVerifyCode();
            certificate.IssuedAt = now;

            var validity = certificate.Enrollment?.Cohort?.Program?.ValidityMonths ?? template.ValidityMonths;
            certificate.ExpiresAt = validity is { } months ? now.AddMonths(months) : null;
            certificate.Status = CertificateStatus.Issued;

            // The event goes out in this same transaction: an issued certificate that was rolled back never told anyone.
            await webhooks.EnqueueAsync(WebhookEvents.CertificateIssued, new
            {
                serial = certificate.Serial,
                type = template.TypeCode,
                verifyCode = certificate.VerifyCode,
                issuedAt = now,
                expiresAt = certificate.ExpiresAt,
            }, now);
        }

        // The serial, QR and expiry stay; the earlier approved version becomes "older version".
        foreach (var older in certificate.Versions.Where(v => v.State == CertificateVersionState.Approved))
        {
            older.State = CertificateVersionState.Superseded;
            older.UpdatedAt = now;
        }

        pending.State = CertificateVersionState.Approved;
        pending.DecidedById = approverId;
        pending.DecidedAt = now;
        pending.OnBehalfOfId = onBehalfOf;
        pending.PdfStatus = PdfStatus.Pending; // CertificatePdfJob renders and signs it
        pending.PdfAttempts = 0;
        pending.UpdatedAt = now;
        certificate.CurrentVersion = pending.Number;
        certificate.UpdatedAt = now;
        var note = (pending.PreparedById == approverId, onBehalfOf) switch
        {
            (true, null) => "prepared and approved by the same person (executive director)",
            (true, _) => $"prepared and approved by the same person (executive director), on behalf of {onBehalfOf}",
            (false, null) => null,
            _ => $"on behalf of {onBehalfOf}",
        };
        certificate.Events.Add(Event(CertificateEventType.Approved, approverId, now, pending.Number, note: note));
    }

    // The executive director holds the whole catalog and, by the institute's decision, may approve a version they
    // prepared themselves. Every other role keeps the separation, enforced here on the server whatever permissions
    // it holds. When the exception is used, the approval records it (see ApproveOneAsync) so the history never reads
    // as a second reviewer who did not exist.
    private async Task<bool> IsTopRoleAsync(Guid userId)
    {
        var user = await unitOfWork.Repository<User, Guid>().GetByIdWithSpecAsync(new UserWithSpecs(userId));
        return user is not null
            && user.UserRoles.Any(r => string.Equals(r.Role.Name, RoleTemplates.Ceo, StringComparison.OrdinalIgnoreCase));
    }

    // Why a certificate can't be approved by this caller right now, or null if it can.
    private static string? ApprovalBlocker(Certificate certificate, Guid approverId, bool topRole)
    {
        var pending = certificate.Pending();
        if (pending is null)
            return "Certificates.NothingPending";
        if (certificate.Status == CertificateStatus.Revoked)
            return "Certificates.NotIssued";

        // Separation of duties, enforced by the server even for someone holding both permissions (scope); the
        // executive director is the one exception, and the approval itself says when they used it.
        return pending.PreparedById == approverId && !topRole ? "Certificates.SelfApproval" : null;
    }

    private BulkApproveResultDto Classify(List<Guid> requested, Dictionary<Guid, Certificate> found, Guid approverId, bool preview, bool topRole)
    {
        var items = requested.Distinct().Select(id =>
        {
            if (!found.TryGetValue(id, out var certificate))
                return new BulkApproveItemDto { CertificateId = id, Outcome = "Skipped", ReasonCode = "Certificates.NotFound" };

            var warnings = certificate.Pending()?.Warnings ?? [];
            var blocker = ApprovalBlocker(certificate, approverId, topRole)
                ?? (warnings.Count > 0 ? "Certificates.HasWarnings" : null); // scope: drafts with warnings stay out of bulk approval
            return new BulkApproveItemDto
            {
                CertificateId = id,
                Outcome = blocker is null ? (preview ? "WillApprove" : "Approved") : "Skipped",
                ReasonCode = blocker,
                Serial = certificate.Serial,
                Warnings = warnings,
            };
        }).ToList();

        var approvable = items.Where(i => i.ReasonCode is null).Select(i => found[i.CertificateId]).ToList();
        return new BulkApproveResultDto
        {
            ApprovedCount = approvable.Count,
            SkippedCount = items.Count - approvable.Count,
            Templates = approvable.Select(c => c.Template!.Code).Distinct().Order().ToList(),
            Items = items,
        };
    }

    // The CEO when the caller approves through a delegation rather than their own permission; null otherwise.
    private async Task<Guid?> OnBehalfOfAsync(Guid approverId)
    {
        var user = await unitOfWork.Repository<User, Guid>().GetByIdWithSpecAsync(new UserWithSpecs(approverId));
        if (user is not null && PermissionCalculator.Compute(user).Contains(Permissions.CertificatesApprove))
            return null;

        var now = Now;
        var delegations = await unitOfWork.Repository<ApprovalDelegation, Guid>()
            .ListAllWithSpecAsync(ApprovalDelegationWithSpecs.ForDelegate(approverId, now));
        return delegations.Where(d => d.StartsAt <= now).Select(d => (Guid?)d.DelegatorId).FirstOrDefault();
    }

    private async Task<(Enrollment? Enrollment, ServiceResult<CertificateDetailsDto>? Error)> LoadEligibleEnrollmentAsync(
        CertificateTemplate template, Guid personId, Guid? enrollmentId)
    {
        if (enrollmentId is null)
            return template.RequiresEnrollment
                ? (null, Fail(localizer["Certificates.EnrollmentRequired"], "Certificates.EnrollmentRequired", 400))
                : (null, null);

        var enrollment = await unitOfWork.Repository<Enrollment, Guid>().GetByIdWithSpecAsync(new EnrollmentWithSpecs(enrollmentId.Value));
        if (enrollment is null || enrollment.PersonId != personId)
            return (null, Fail(localizer["Enrollments.NotFound"], "Enrollments.NotFound", 404));

        // Scope: no draft for a registration whose payment the CEO hasn't confirmed.
        if (!enrollment.EligibleForCertificate())
            return (null, Fail(localizer["Certificates.PaymentNotConfirmed"], "Certificates.PaymentNotConfirmed", 409));

        return (enrollment, null);
    }

    // The organisation templates: the facility's own names are the holder, and there is no enrollment or program.
    private static CertificateVersion Snapshot(Facility facility, Dictionary<string, string> fields, bool eligibilityConfirmed,
        Guid preparedById, DateTime now) => new()
        {
            HolderName = facility.Name,
            HolderNameAr = facility.NameAr,
            Fields = fields.ToDictionary(f => f.Key, f => f.Value.Trim()),
            Warnings = string.IsNullOrWhiteSpace(facility.NameAr) ? ["Certificates.Warning.NoArabicName"] : [],
            EligibilityConfirmed = eligibilityConfirmed,
            PreparedById = preparedById,
            PreparedAt = now,
            CreatedAt = now,
            UpdatedAt = now,
        };

    private static CertificateVersion Snapshot(Person person, Enrollment? enrollment, Dictionary<string, string> fields, bool eligibilityConfirmed,
        Guid preparedById, DateTime now)
    {
        var program = enrollment?.Cohort?.Program;
        List<string> warnings = [];
        if (string.IsNullOrWhiteSpace(person.FullNameAr))
            warnings.Add("Certificates.Warning.NoArabicName");
        if (enrollment is not null && enrollment.Status != EnrollmentStatus.Completed)
            warnings.Add("Certificates.Warning.EnrollmentNotCompleted");

        return new CertificateVersion
        {
            HolderName = person.FullName,
            HolderNameAr = person.FullNameAr,
            ProgramTitle = program?.Title,
            ProgramTitleAr = program?.TitleAr,
            Hours = program?.Hours,
            StartDate = enrollment?.Cohort?.StartDate,
            EndDate = enrollment?.Cohort?.EndDate,
            Fields = fields.ToDictionary(f => f.Key, f => f.Value.Trim()),
            Warnings = warnings,
            EligibilityConfirmed = eligibilityConfirmed,
            PreparedById = preparedById,
            PreparedAt = now,
            CreatedAt = now,
            UpdatedAt = now,
        };
    }

    // Every field the template defines must be filled, and nothing else may be sent.
    private ServiceResult<CertificateDetailsDto>? FieldErrors(CertificateTemplate template, Dictionary<string, string> fields)
    {
        var errors = new Dictionary<string, string[]>();
        foreach (var key in template.Fields.Where(k => !fields.TryGetValue(k, out var v) || string.IsNullOrWhiteSpace(v)))
            errors[$"fields.{key}"] = [localizer["Validation.Required"]];
        foreach (var key in fields.Keys.Where(k => !template.Fields.Contains(k)))
            errors[$"fields.{key}"] = [localizer["Certificates.UnknownField"]];
        foreach (var (key, value) in fields.Where(f => f.Value.Length > 500))
            errors[$"fields.{key}"] = [localizer["Validation.MaxLength", 500]];

        return errors.Count == 0
            ? null
            : ServiceResult<CertificateDetailsDto>.ValidationError(errors, localizer[ErrorCodes.ValidationFailed]);
    }

    private CertificateListFilter BuildFilter(CertificateQueryDto query, DateTime now)
    {
        var status = query.Status?.ToLowerInvariant();
        var term = query.Search?.Trim();
        var normalized = SearchNormalizer.Normalize(term);
        return new CertificateListFilter(
            Status: status switch
            {
                "draft" or "pendingapproval" or "returned" => CertificateStatus.Draft,
                "issued" or "expired" => CertificateStatus.Issued,
                "suspended" => CertificateStatus.Suspended,
                "revoked" => CertificateStatus.Revoked,
                _ => null,
            },
            VersionState: status switch
            {
                "pendingapproval" => CertificateVersionState.PendingApproval,
                "returned" => CertificateVersionState.Returned,
                _ => null,
            },
            ExpiredBefore: status == "expired" ? now : null,
            ExpiringBetween: query.ExpiringWithinDays is { } days ? (now, now.AddDays(days)) : null,
            TemplateCode: query.TemplateCode?.ToUpperInvariant(),
            CohortId: query.CohortId,
            ProgramId: query.ProgramId,
            PersonId: query.PersonId,
            IssuedFrom: query.IssuedFrom?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
            IssuedTo: query.IssuedTo?.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
            CorrectedOnly: query.CorrectedOnly,
            Search: normalized.Length == 0 ? null : normalized,
            SerialSearch: string.IsNullOrEmpty(term) ? null : term.ToUpperInvariant());
    }

    private async Task<ServiceResult<PaginatedResultDto<CertificateProfileDto>>> PageAsync(CertificateWithSpecs spec, PaginationSpecification paging, DateTime now)
    {
        var repo = unitOfWork.Repository<Certificate, Guid>();
        var items = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<CertificateProfileDto>>.Ok(new PaginatedResultDto<CertificateProfileDto>(
            items.Select(c => c.ToProfileDto(now)).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    // Bulk: the whole batch in one tracked query (Architecture rule 11); capped at MaxBulk by the validator.
    private async Task<Dictionary<Guid, Certificate>> LoadManyAsync(List<Guid> ids) =>
        (await unitOfWork.Repository<Certificate, Guid>().ListAllWithSpecForUpdateAsync(CertificateWithSpecs.ByIds(ids.Distinct().ToList())))
            .ToDictionary(c => c.Id);

    private Task<Certificate?> LoadAsync(Guid id) =>
        unitOfWork.Repository<Certificate, Guid>().GetByIdWithSpecAsync(new CertificateWithSpecs(id));

    private async Task<ServiceResult<CertificateDetailsDto>> SaveAsync(Certificate certificate, string message)
    {
        certificate.UpdatedAt = Now;
        certificate.RowVersion = Guid.NewGuid().ToByteArray();
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            logger.LogWarning("Certificate {CertificateId} changed concurrently", certificate.Id);
            return Fail(localizer["Common.ChangedConcurrently"], "Common.ChangedConcurrently", 409);
        }

        // After the commit: whoever the change concerns hears about it in the bell (a failed push never fails this).
        await inApp.PublishAsync();

        // Suspension, revocation and corrections must show on the public page at once, not after the cache expires.
        await ForgetVerificationAsync(certificate);
        return Ok(certificate, message);
    }

    private Task ForgetVerificationAsync(Certificate certificate) =>
        certificate.VerifyCode is null ? Task.CompletedTask : cache.RemoveAsync(VerificationCacheKeys.Code(certificate.VerifyCode));

    // What the issuer actually confirmed, in words, recorded on the certificate's own history so the audit log tells
    // a program template apart from one that is not tied to a program. The two must never read the same: the first is
    // an attendance and assessment claim (CERT-F02), the second is only an entitlement to the document.
    private static string AttestationNote(CertificateTemplate template, IReadOnlyDictionary<string, string> fields)
    {
        if (template.RequiresEnrollment)
            return "Eligibility: the holder attended, was assessed and earned this document (CERT-F02).";

        var details = string.Join("; ", fields.Where(f => !string.IsNullOrWhiteSpace(f.Value)).Select(f => $"{f.Key}={f.Value}"));
        var note = $"Eligibility: the holder is entitled to this document; {template.TypeCode} is not tied to a program or an assessment."
            + (details.Length > 0 ? $" Stated on the document: {details}." : "");
        // The column holds 1000 characters and five long fields are more; the version keeps them whole.
        return note.Length > 1000 ? $"{note[..999]}…" : note;
    }

    private static CertificateEvent Event(CertificateEventType type, Guid actorId, DateTime at, int? version, string? reason = null, string? note = null) =>
        new() { Type = type, ActorId = actorId, At = at, VersionNumber = version, Reason = reason, Note = note, CreatedAt = at, UpdatedAt = at };

    private ServiceResult<CertificateDetailsDto> Ok(Certificate certificate, string? message = null) =>
        ServiceResult<CertificateDetailsDto>.Ok(certificate.ToDetailsDto(Now, urls.Value), message ?? "Success");

    private static ServiceResult<CertificateDetailsDto> Fail(string message, string code, int status) =>
        ServiceResult<CertificateDetailsDto>.Fail(message, code, status);

    private ServiceResult<CertificateDetailsDto> NotFound(Guid id)
    {
        logger.LogWarning("Certificate {CertificateId} not found", id);
        return Fail(localizer["Certificates.NotFound"], "Certificates.NotFound", 404);
    }

    // Only a draft that was never issued; an issued certificate is revoked, and the register keeps it.
    public async Task<ServiceResult> DeleteAsync(Guid id, bool mayDeleteRevoked)
    {
        var certificate = await unitOfWork.Repository<Certificate, Guid>().GetByIdAsync(id);
        return await unitOfWork.DeleteAsync(certificate, "Certificates.NotFound", localizer, certificate?.Status == CertificateStatus.Draft || (mayDeleteRevoked && certificate?.Status == CertificateStatus.Revoked));
    }
}
