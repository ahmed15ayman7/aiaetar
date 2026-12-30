using System.Security.Cryptography;
using System.Text;

using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.DocumentSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.DocumentService.Dtos;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.StepUpService;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.DocumentService;

// The rest of the document register: the results transcript, the professional assessment report and the four
// reports the institute prepares outside the system. Same lifecycle as a certificate: draft, approval with the
// approver's second factor (whoever prepared it may approve it too, unlike a certificate), a number, a QR, and a public page that never shows more than it should.
public class DocumentService(
    IUnitOfWork unitOfWork,
    IStepUpService stepUp,
    IInAppNotificationService inApp,
    IFileService fileService,
    TimeProvider timeProvider,
    IOptions<UrlSettings> urls,
    IStringLocalizer<SharedResource> localizer,
    ILogger<DocumentService> logger) : IDocumentService
{
    private const string Crockford = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<PaginatedResultDto<DocumentProfileDto>>> GetAllAsync(DocumentQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var filter = new DocumentListFilter(
            ParseOrNull<DocumentKind>(query.Kind),
            ParseOrNull<DocumentStatus>(query.Status),
            query.PersonId,
            query.FacilityId,
            query.Search?.Trim());
        var spec = new DocumentWithSpecs(filter, paging);
        var repo = unitOfWork.Repository<Document, Guid>();

        var documents = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<DocumentProfileDto>>.Ok(new PaginatedResultDto<DocumentProfileDto>(
            documents.Select(ToProfileDto).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<DocumentDetailsDto>> GetDetailsAsync(Guid id)
    {
        var document = await LoadAsync(id);
        return document is null ? NotFound(id) : ServiceResult<DocumentDetailsDto>.Ok(ToDetailsDto(document));
    }

    public async Task<ServiceResult<DocumentDetailsDto>> CreateAsync(Guid callerId, CreateDocumentDto dto)
    {
        if (!Enum.TryParse<DocumentKind>(dto.Kind, ignoreCase: true, out var kind))
            return Fail(localizer["Documents.KindUnknown"], "Documents.KindUnknown", 400);

        logger.LogInformation("User {CallerId} drafting a {Kind} document", callerId, kind);

        Document document;
        if (kind == DocumentKind.ResultsTranscript)
        {
            var generated = await TranscriptAsync(callerId, dto);
            if (generated.Document is null)
                return Fail(generated.Error!, generated.ErrorCode!, generated.StatusCode);
            document = generated.Document;
        }
        else if (kind.IsUploaded())
        {
            var prepared = await UploadedAsync(callerId, kind, dto);
            if (prepared.Document is null)
                return Fail(prepared.Error!, prepared.ErrorCode!, prepared.StatusCode);
            document = prepared.Document;
        }
        else
        {
            var form = await FormAsync(callerId, kind, dto);
            if (form.Document is null)
                return Fail(form.Error!, form.ErrorCode!, form.StatusCode);
            document = form.Document;
        }

        var repo = unitOfWork.Repository<Document, Guid>();
        await repo.AddAsync(document);
        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Document {DocumentId} drafted as {Kind}", document.Id, kind);
        return ServiceResult<DocumentDetailsDto>.Ok(ToDetailsDto(document), localizer["Documents.Drafted"]);
    }

    public async Task<ServiceResult<DocumentDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdateDocumentDto dto)
    {
        var document = await LoadAsync(id);
        if (document is null)
            return NotFound(id);
        if (document.Status != DocumentStatus.Draft)
            return Fail(localizer["Documents.NotEditable"], "Documents.NotEditable", 409);

        document.Title = dto.Title?.Trim() ?? document.Title;
        document.TitleAr = dto.TitleAr?.Trim() ?? document.TitleAr;
        document.Summary = dto.Summary?.Trim() ?? document.Summary;
        document.SummaryAr = dto.SummaryAr?.Trim() ?? document.SummaryAr;
        if (dto.SourceFileId is not null || dto.SourceFileArId is not null)
        {
            if (!document.Kind.IsUploaded() || !await AreDocumentFilesAsync(dto.SourceFileId, dto.SourceFileArId))
                return Fail(localizer["Documents.SourceNotFound"], "Documents.SourceNotFound", 404);
            document.SourceFileId = dto.SourceFileId ?? document.SourceFileId;
            document.SourceFileArId = dto.SourceFileArId ?? document.SourceFileArId;
        }
        if (document.Kind == DocumentKind.ExternalCertificate)
        {
            document.ExternalIssuer = dto.ExternalIssuer?.Trim() ?? document.ExternalIssuer;
            if (dto.ExternalNumber?.Trim() is { Length: > 0 } number && number != document.ExternalNumber)
            {
                document.ExternalNumber = number;
                if (!await TakeNumberAsCodeAsync(document))
                    return Fail(localizer["Documents.ExternalNumberTaken"], "Documents.ExternalNumberTaken", 409);
            }
            document.ExternalIssuedOn = dto.ExternalIssuedOn ?? document.ExternalIssuedOn;
            document.ExpiresAt = dto.ExternalValidUntil is { } until ? EndOf(until) : document.ExpiresAt;
            document.ExternalUrl = dto.ExternalUrl?.Trim() ?? document.ExternalUrl;
            if (document.ExternalIssuedOn is { } issued && document.ExpiresAt < EndOf(issued))
                return Fail(localizer["Documents.ExternalDates"], "Documents.ExternalDates", 400);
        }

        document.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<DocumentDetailsDto>.Ok(ToDetailsDto(document), localizer["Documents.Updated"]);
    }

    public async Task<ServiceResult<DocumentDetailsDto>> SubmitAsync(Guid callerId, Guid id)
    {
        var document = await LoadAsync(id);
        if (document is null)
            return NotFound(id);
        if (document.Status != DocumentStatus.Draft)
            return Fail(localizer["Documents.NotDraft"], "Documents.NotDraft", 409);
        if (document.Kind.IsUploaded() && document.SourceFileId is null && document.SourceFileArId is null)
            return Fail(localizer["Documents.SourceMissing"], "Documents.SourceMissing", 409);

        document.Status = DocumentStatus.PendingApproval;
        document.UpdatedAt = Now;
        await inApp.QueueAsync(InAppNotificationEvents.DocumentSubmitted(document));
        await unitOfWork.SaveChangesAsync();
        await inApp.PublishAsync();
        return ServiceResult<DocumentDetailsDto>.Ok(ToDetailsDto(document), localizer["Documents.Submitted"]);
    }

    public async Task<ServiceResult<DocumentDetailsDto>> ApproveAsync(Guid callerId, Guid id, ApproveDocumentDto dto)
    {
        var document = await LoadAsync(id);
        if (document is null)
            return NotFound(id);
        if (document.Status != DocumentStatus.PendingApproval)
            return Fail(localizer["Documents.NotPending"], "Documents.NotPending", 409);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<DocumentDetailsDto>();

        if (document.VerifyCode is null && document.Kind == DocumentKind.ExternalCertificate && !await TakeNumberAsCodeAsync(document))
            return Fail(localizer["Documents.ExternalNumberTaken"], "Documents.ExternalNumberTaken", 409);

        var now = Now;
        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            var serial = await unitOfWork.NextDocumentSerialAsync(document.Kind.Code(), now.Year);
            document.Number = $"DOC-{document.Kind.Code()}-{now.Year}-{serial:00000}";
            document.VerifyCode ??= NewVerifyCode();
            document.Status = DocumentStatus.Issued;
            document.IssuedAt = now;
            document.UpdatedAt = now;
            document.RowVersion = Guid.NewGuid().ToByteArray();
            await unitOfWork.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        logger.LogInformation("Document {DocumentId} issued as {Number}", id, document.Number);
        return ServiceResult<DocumentDetailsDto>.Ok(ToDetailsDto(document), localizer["Documents.Approved", document.Number!]);
    }

    public async Task<ServiceResult<DocumentDetailsDto>> WithdrawAsync(Guid callerId, Guid id, WithdrawDocumentDto dto)
    {
        var document = await LoadAsync(id);
        if (document is null)
            return NotFound(id);
        if (document.Status != DocumentStatus.Issued)
            return Fail(localizer["Documents.NotIssued"], "Documents.NotIssued", 409);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<DocumentDetailsDto>();

        document.Status = DocumentStatus.Withdrawn;
        document.WithdrawalReason = dto.Reason.Trim();
        document.WithdrawnAt = Now;
        document.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<DocumentDetailsDto>.Ok(ToDetailsDto(document), localizer["Documents.Withdrawn"]);
    }

    public async Task<ServiceResult<PublicDocumentDto>> VerifyAsync(string code)
    {
        var document = await FindPublicAsync(code);
        if (document is null)
        {
            logger.LogInformation("Document verification missed for {Code}", new string(code.Where(char.IsLetterOrDigit).ToArray()));
            return ServiceResult<PublicDocumentDto>.NotFound(localizer["Documents.VerifyNotFound"], "Documents.VerifyNotFound");
        }

        var expired = document.Status == DocumentStatus.Issued && document.ExpiresAt is { } expires && expires < Now;
        var status = document.Status switch
        {
            DocumentStatus.Withdrawn => "Withdrawn",
            _ => expired ? "Expired" : "Valid",
        };

        var external = document.Kind == DocumentKind.ExternalCertificate;
        return ServiceResult<PublicDocumentDto>.Ok(new PublicDocumentDto
        {
            Status = status,
            KindName = document.Kind.Name(),
            KindNameAr = document.Kind.NameAr(),
            Title = document.Title,
            TitleAr = document.TitleAr,
            HolderName = document.HolderName,
            Number = document.Number,
            IssuedAt = document.IssuedAt,
            ExpiresAt = document.ExpiresAt,
            HasFile = PublicFileId(document, arabic: false) is not null,
            HasFileAr = PublicFileId(document, arabic: true) is not null,
            Scope = external ? document.Summary : null,
            ScopeAr = external ? document.SummaryAr : null,
            ExternalIssuer = document.ExternalIssuer,
            ExternalNumber = document.ExternalNumber,
            ExternalIssuedOn = document.ExternalIssuedOn,
            ExternalUrl = document.ExternalUrl,
            Disclaimer = external ? localizer["Documents.ExternalDisclaimer", document.ExternalIssuer!] : localizer["Documents.Disclaimer"],
        });
    }

    public async Task<ServiceResult<FileDownload>> GetPublicFileAsync(string code, bool arabic)
    {
        var document = await FindPublicAsync(code);
        var download = document is not null && PublicFileId(document, arabic) is { } fileId ? await fileService.OpenTrustedAsync(fileId) : null;
        return download is null
            ? ServiceResult<FileDownload>.NotFound(localizer["Files.NotFound"], "Files.NotFound")
            : ServiceResult<FileDownload>.Ok(download with { FileName = $"AIAETAR-{document!.Number}-{(arabic ? "ar" : "en")}.pdf" });
    }

    // A manual or a certificate is opened from the QR printed in it. The other uploaded kinds are reports about the
    // facility (an internal audit, a readiness assessment), so their files stay inside. Nothing opens after withdrawal.
    private static Guid? PublicFileId(Document document, bool arabic) =>
        document.Kind.CarriesQr() && document.Status == DocumentStatus.Issued
            ? arabic ? document.SourceFileArId : document.SourceFileId
            : null;

    // What a code answers in public: never a draft or a document still waiting for approval.
    private async Task<Document?> FindPublicAsync(string code)
    {
        var normalized = Normalize(code);
        var document = await unitOfWork.Repository<Document, Guid>().GetByIdWithSpecAsync(DocumentWithSpecs.ByVerifyCode(normalized));
        return document?.Status is DocumentStatus.Draft or DocumentStatus.PendingApproval ? null : document;
    }

    private async Task<(Document? Document, string? Error, string? ErrorCode, int StatusCode)> TranscriptAsync(Guid callerId, CreateDocumentDto dto)
    {
        if (dto.EnrollmentId is not { } enrollmentId)
            return (null, localizer["Documents.EnrollmentRequired"], "Documents.EnrollmentRequired", 400);

        var enrollment = await unitOfWork.Repository<Enrollment, Guid>().GetByIdAsync(enrollmentId);
        if (enrollment is null)
            return (null, localizer["Documents.EnrollmentNotFound"], "Documents.EnrollmentNotFound", 404);
        if (enrollment.CompletedAt is null)
            return (null, localizer["Documents.EnrollmentIncomplete"], "Documents.EnrollmentIncomplete", 409);

        var cohort = await unitOfWork.Repository<Cohort, Guid>().GetByIdAsync(enrollment.CohortId);
        var program = cohort is null ? null : await unitOfWork.Repository<TrainingProgram, Guid>().GetByIdAsync(cohort.ProgramId);
        var person = await unitOfWork.Repository<Person, Guid>().GetByIdAsync(enrollment.PersonId);
        if (cohort is null || program is null || person is null)
            return (null, localizer["Documents.EnrollmentNotFound"], "Documents.EnrollmentNotFound", 404);

        var modules = await unitOfWork.Repository<ProgramModule, Guid>().ListAllWithSpecAsync(new ProgramModulesSpec(program.Id));

        var hours = modules.Count > 0 ? modules.Sum(m => m.Hours) : program.Hours;
        // No figure recorded and no modules to add up: the transcript says nothing about hours rather than inventing one.
        var hoursText = hours is { } total ? $" ({total} hours)" : string.Empty;
        var hoursTextAr = hours is { } totalAr ? $" ({totalAr} ساعة)" : string.Empty;
        var ordered = modules.OrderBy(m => m.Order).ToList();
        var summary = new StringBuilder()
            .Append("Programme: ").Append(program.Title).Append(hoursText).Append(". Cohort ")
            .Append(cohort.Code).Append(". Completed ").Append(enrollment.CompletedAt.Value.ToString("yyyy-MM-dd")).Append('.');
        var summaryAr = new StringBuilder()
            .Append("البرنامج: ").Append(program.TitleAr ?? program.Title).Append(hoursTextAr).Append(". الدفعة ")
            .Append(cohort.Code).Append('.');
        if (ordered.Count > 0)
        {
            summary.Append(" Modules: ").AppendJoin("; ", ordered.Select((m, i) => $"{i + 1}. {m.Title} ({m.Hours}h)")).Append('.');
            summaryAr.Append(" الوحدات: ").AppendJoin("; ", ordered.Select((m, i) => $"{i + 1}. {m.TitleAr ?? m.Title} ({m.Hours} ساعة)")).Append('.');
        }

        var now = Now;
        return (new Document
        {
            Kind = DocumentKind.ResultsTranscript,
            HolderPersonId = person.Id,
            EnrollmentId = enrollment.Id,
            HolderName = person.FullName,
            HolderNameAr = person.FullNameAr,
            Title = dto.Title?.Trim() ?? $"Results transcript - {program.Title}",
            TitleAr = dto.TitleAr?.Trim() ?? $"بيان النتائج والساعات - {program.TitleAr ?? program.Title}",
            Summary = summary.ToString(),
            SummaryAr = summaryAr.ToString(),
            Status = DocumentStatus.Draft,
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        }, null, null, 200);
    }

    private async Task<(Document? Document, string? Error, string? ErrorCode, int StatusCode)> UploadedAsync(
        Guid callerId, DocumentKind kind, CreateDocumentDto dto)
    {
        if (dto.FacilityId is not { } facilityId)
            return (null, localizer["Documents.FacilityRequired"], "Documents.FacilityRequired", 400);
        // A kind that carries its QR is drafted first: the QR goes into it, and the finished PDF comes after. Submission still needs it.
        if (dto.SourceFileId is null && dto.SourceFileArId is null && !kind.CarriesQr())
            return (null, localizer["Documents.SourceMissing"], "Documents.SourceMissing", 400);

        var facility = await unitOfWork.Repository<Facility, Guid>().GetByIdAsync(facilityId);
        if (facility is null)
            return (null, localizer["Facilities.NotFound"], "Facilities.NotFound", 404);
        if (!await AreDocumentFilesAsync(dto.SourceFileId, dto.SourceFileArId))
            return (null, localizer["Documents.SourceNotFound"], "Documents.SourceNotFound", 404);

        var external = kind == DocumentKind.ExternalCertificate;
        var printed = kind.CarriesQr() && !external && dto.VerifyCode is { Length: > 0 } code ? code.Trim().ToUpperInvariant() : null;
        if (printed is not null && await unitOfWork.Repository<Document, Guid>().CountWithSpecAsync(DocumentWithSpecs.HoldingVerifyCode(printed)) > 0)
            return (null, localizer["Documents.CodeTaken"], "Documents.CodeTaken", 409);

        var now = Now;
        var document = new Document
        {
            Kind = kind,
            ExternalIssuer = external ? dto.ExternalIssuer?.Trim() : null,
            ExternalNumber = external ? dto.ExternalNumber?.Trim() : null,
            ExternalIssuedOn = external ? dto.ExternalIssuedOn : null,
            ExternalUrl = external && dto.ExternalUrl is { Length: > 0 } ? dto.ExternalUrl.Trim() : null,
            ExpiresAt = external && dto.ExternalValidUntil is { } until ? EndOf(until) : null,
            HolderFacilityId = facility.Id,
            HolderName = facility.Name,
            HolderNameAr = facility.NameAr,
            Title = dto.Title?.Trim() ?? kind.Name(),
            TitleAr = dto.TitleAr?.Trim() ?? kind.NameAr(),
            Summary = dto.Summary?.Trim(),
            SummaryAr = dto.SummaryAr?.Trim(),
            SourceFileId = dto.SourceFileId,
            SourceFileArId = dto.SourceFileArId,
            VerifyCode = kind.CarriesQr() ? printed ?? NewVerifyCode() : null,
            Status = DocumentStatus.Draft,
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        return external && !await TakeNumberAsCodeAsync(document)
            ? (null, localizer["Documents.ExternalNumberTaken"], "Documents.ExternalNumberTaken", 409)
            : (document, null, null, 200);
    }

    private async Task<(Document? Document, string? Error, string? ErrorCode, int StatusCode)> FormAsync(
        Guid callerId, DocumentKind kind, CreateDocumentDto dto)
    {
        if (dto.PersonId is not { } personId)
            return (null, localizer["Documents.PersonRequired"], "Documents.PersonRequired", 400);

        var person = await unitOfWork.Repository<Person, Guid>().GetByIdAsync(personId);
        if (person is null)
            return (null, localizer["People.NotFound"], "People.NotFound", 404);

        var now = Now;
        return (new Document
        {
            Kind = kind,
            HolderPersonId = person.Id,
            HolderName = person.FullName,
            HolderNameAr = person.FullNameAr,
            Title = dto.Title?.Trim() ?? kind.Name(),
            TitleAr = dto.TitleAr?.Trim() ?? kind.NameAr(),
            Summary = dto.Summary?.Trim(),
            SummaryAr = dto.SummaryAr?.Trim(),
            Status = DocumentStatus.Draft,
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        }, null, null, 200);
    }

    private static DocumentProfileDto ToProfileDto(Document document) => new()
    {
        Id = document.Id,
        Kind = document.Kind.ToString(),
        KindName = document.Kind.Name(),
        Title = document.Title,
        HolderName = document.HolderName,
        Number = document.Number,
        Status = document.Status.ToString(),
        IssuedAt = document.IssuedAt,
    };

    private DocumentDetailsDto ToDetailsDto(Document document) => new()
    {
        Id = document.Id,
        Kind = document.Kind.ToString(),
        KindName = document.Kind.Name(),
        KindNameAr = document.Kind.NameAr(),
        Title = document.Title,
        TitleAr = document.TitleAr,
        PersonId = document.HolderPersonId,
        FacilityId = document.HolderFacilityId,
        EnrollmentId = document.EnrollmentId,
        HolderName = document.HolderName,
        HolderNameAr = document.HolderNameAr,
        Summary = document.Summary,
        SummaryAr = document.SummaryAr,
        SourceFileId = document.SourceFileId,
        SourceFileArId = document.SourceFileArId,
        ExternalIssuer = document.ExternalIssuer,
        ExternalNumber = document.ExternalNumber,
        ExternalIssuedOn = document.ExternalIssuedOn,
        ExternalUrl = document.ExternalUrl,
        Number = document.Number,
        VerifyCode = document.VerifyCode,
        VerifyUrl = document.VerifyCode is null ? null : urls.Value.SiteLink($"verify/document/{PrintedCode(document)}"),
        Status = document.Status.ToString(),
        IssuedAt = document.IssuedAt,
        ExpiresAt = document.ExpiresAt,
        WithdrawnAt = document.WithdrawnAt,
        WithdrawalReason = document.WithdrawalReason,
    };

    // A certificate is good through the whole of its last day, in Cairo.
    private static DateTime EndOf(DateOnly day) => CairoTime.ToUtc(day.ToDateTime(new TimeOnly(23, 59, 59)));

    // Every id given is a stored document file; one not given has nothing to check.
    private async Task<bool> AreDocumentFilesAsync(params Guid?[] fileIds)
    {
        foreach (var fileId in fileIds.OfType<Guid>())
            if (await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(fileId) is not { Bucket: FileBucket.Documents })
                return false;
        return true;
    }

    private Task<Document?> LoadAsync(Guid id) =>
        unitOfWork.Repository<Document, Guid>().GetByIdWithSpecAsync(new DocumentWithSpecs(id));

    private static TEnum? ParseOrNull<TEnum>(string? value) where TEnum : struct, Enum =>
        Enum.TryParse<TEnum>(value, ignoreCase: true, out var parsed) ? parsed : null;

    // Another body's certificate is looked up here by the number its issuer and IAF know it by: one code everywhere.
    // A record that no longer speaks for that number (deleted, withdrawn or run out) gives it up, so a renewal under the
    // same number keeps the printed QR. False when a live record holds it.
    private async Task<bool> TakeNumberAsCodeAsync(Document document)
    {
        var code = Normalize(document.ExternalNumber!);
        // shortcut: a number that does not fit the 16-character column gets a random code; widen the column if one turns up.
        if (code.Length is < 4 or > 16 || !code.All(char.IsAsciiLetterOrDigit))
        {
            document.VerifyCode = NewVerifyCode();
            return true;
        }

        var holder = await unitOfWork.Repository<Document, Guid>().GetByIdWithSpecAsync(DocumentWithSpecs.HoldingVerifyCode(code));
        if (holder is not null && holder.Id != document.Id)
        {
            if (holder.Kind != DocumentKind.ExternalCertificate
                || (holder.DeletedAt is null && holder.Status != DocumentStatus.Withdrawn && !(holder.ExpiresAt < Now)))
                return false;
            holder.VerifyCode = null;
            // The code is unique, so the old record lets go before the new one takes it.
            await unitOfWork.SaveChangesAsync();
        }

        document.VerifyCode = code;
        return true;
    }

    // Letters people misread are stored as digits; a link shows the issuer's own number instead.
    private static string? PrintedCode(Document document) =>
        document is { Kind: DocumentKind.ExternalCertificate, ExternalNumber: { } number } && Normalize(number) == document.VerifyCode
            ? new string(number.ToUpperInvariant().Where(char.IsAsciiLetterOrDigit).ToArray())
            : document.VerifyCode;

    private static string Normalize(string code) =>
        new string(code.ToUpperInvariant().Where(char.IsLetterOrDigit).ToArray()).Replace('O', '0').Replace('I', '1').Replace('L', '1');

    private static string NewVerifyCode() =>
        new(Enumerable.Range(0, 10).Select(_ => Crockford[RandomNumberGenerator.GetInt32(Crockford.Length)]).ToArray());

    private ServiceResult<DocumentDetailsDto> NotFound(Guid id)
    {
        logger.LogWarning("Document {DocumentId} not found", id);
        return ServiceResult<DocumentDetailsDto>.NotFound(localizer["Documents.NotFound"], "Documents.NotFound");
    }

    private ServiceResult<DocumentDetailsDto> Fail(string message, string errorCode, int statusCode) =>
        ServiceResult<DocumentDetailsDto>.Fail(message, errorCode, statusCode);

    public async Task<ServiceResult> DeleteAsync(Guid id)
    {
        var document = await unitOfWork.Repository<Document, Guid>().GetByIdAsync(id);
        return await unitOfWork.DeleteAsync(document, "Documents.NotFound", localizer, document?.Status == DocumentStatus.Draft);
    }
}
