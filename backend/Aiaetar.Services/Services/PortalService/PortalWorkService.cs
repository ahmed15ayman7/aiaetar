using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.AssistantSpecifications;
using Aiaetar.Repository.Specifications.BadgeSpecifications;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Repository.Specifications.DocumentSpecifications;
using Aiaetar.Repository.Specifications.ManualSpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.PortalSpecifications;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.BadgeService;
using Aiaetar.Services.Services.CertificateService;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Services.PortalService.Dtos;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.PortalService;

// What the institute holds for a facility (badges, certificates, documents, the manual's file, courses, payments), and
// what the facility sends back about it. A file opens only through the record that names it, never by its own id.
public interface IPortalWorkService
{
    Task<ServiceResult<PortalBadgesDto>> GetBadgesAsync(PortalMember member);
    Task<ServiceResult<PortalBadgesDto>> SendConditionAsync(PortalMember member, Guid badgeId, int position, Stream file, string fileName);
    Task<ServiceResult<FileDownload>> OpenCertificateAsync(PortalMember member, Guid id);
    Task<ServiceResult<IReadOnlyList<PortalDocumentDto>>> GetDocumentsAsync(PortalMember member);
    Task<ServiceResult<FileDownload>> OpenDocumentAsync(PortalMember member, Guid id);
    Task<ServiceResult<FileDownload>> OpenManualAsync(PortalMember member);
    Task<ServiceResult<IReadOnlyList<PortalUnansweredDto>>> GetUnansweredAsync(PortalMember member);
    Task<ServiceResult<PortalTrainingDto>> GetTrainingAsync(PortalMember member);
    Task<ServiceResult<PortalTrainingDto>> SetTraineeDepartmentAsync(PortalMember member, Guid enrollmentId, SetTraineeDepartmentDto dto);
    Task<ServiceResult<PortalPaymentsDto>> GetPaymentsAsync(PortalMember member);
    Task<ServiceResult<PortalPaymentsDto>> SendReceiptAsync(PortalMember member, Guid cohortId, SendContractReceiptDto dto, Stream file, string fileName);
    Task<ServiceResult<FileDownload>> OpenReceiptAsync(PortalMember member, Guid cohortId);
}

public class PortalWorkService(
    IUnitOfWork unitOfWork,
    IFileService files,
    IInAppNotificationService inApp,
    IOptions<UrlSettings> urls,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<PortalWorkService> logger) : IPortalWorkService
{
    private const int Documents = 100;
    private const int Unanswered = 20;

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    // ---- Badges and certificates ---------------------------------------------------------------------------

    public async Task<ServiceResult<PortalBadgesDto>> GetBadgesAsync(PortalMember member)
    {
        var now = Now;
        var badges = await unitOfWork.Repository<Badge, Guid>().ListAllWithSpecAsync(BadgeWithSpecs.ForPortal(member.FacilityId));
        var certificates = await unitOfWork.Repository<Certificate, Guid>().ListAllWithSpecAsync(CertificateWithSpecs.OfFacility(member.FacilityId));
        return ServiceResult<PortalBadgesDto>.Ok(new PortalBadgesDto
        {
            Badges = badges.Select(b => new PortalBadgeDto
            {
                Id = b.Id,
                Type = b.Type.ToString(),
                TypeName = LocalizedText.Pick(b.Type.TypeName(), b.Type.TypeNameAr()),
                Scope = LocalizedText.Pick(b.Scope ?? string.Empty, b.ScopeAr),
                Number = b.Number,
                VerifyUrl = b.VerifyCode is null ? null : urls.Value.SiteLink($"verify/badge/{b.VerifyCode}"),
                Status = b.Status == BadgeStatus.Issued && b.ExpiresAt < now ? "Expired" : b.Status.ToString(),
                IssuedAt = b.IssuedAt,
                ExpiresAt = b.ExpiresAt,
                Conditions = b.Conditions.OrderBy(c => c.Position).Select(c => new PortalConditionDto
                {
                    Position = c.Position,
                    Title = LocalizedText.Pick(c.Title, c.TitleAr),
                    State = StateOf(b, c, now),
                    SentAt = c.SubmittedAt,
                }).ToList(),
            }).ToList(),
            Certificates = certificates.Select(c => new PortalCertificateDto
            {
                Id = c.Id,
                Title = LocalizedText.Pick(c.Template!.Name, c.Template.NameAr),
                Serial = c.Serial,
                Status = c.EffectiveStatus(now),
                IssuedAt = c.IssuedAt,
                ExpiresAt = c.ExpiresAt,
                VerifyUrl = c.VerifyCode is null ? null : urls.Value.SiteLink($"verify/{c.VerifyCode}"),
                HasFile = CertificateFile(c) is not null,
            }).ToList(),
        });
    }

    public async Task<ServiceResult<PortalBadgesDto>> SendConditionAsync(PortalMember member, Guid badgeId, int position, Stream file, string fileName)
    {
        logger.LogInformation("User {UserId} sending evidence for condition {Position} of badge {BadgeId}", member.UserId, position, badgeId);
        var badge = await unitOfWork.Repository<Badge, Guid>().GetByIdWithSpecAsync(BadgeWithSpecs.ForPortal(member.FacilityId, badgeId));
        if (badge is null)
            return Fail<PortalBadgesDto>("Badges.NotFound", 404);
        if (badge.Conditions.FirstOrDefault(c => c.Position == position) is not { } condition)
            return Fail<PortalBadgesDto>("Badges.ConditionNotFound", 404);
        if (StateOf(badge, condition, Now) == Accepted)
            return Fail<PortalBadgesDto>("Badges.ConditionAccepted", 409);

        var stored = await files.UploadAsync(FileBucket.Reports, file, fileName, member.UserId);
        if (!stored.Success)
            return stored.AsFailure<PortalBadgesDto>();

        var now = Now;
        condition.SubmittedFileId = stored.Data!.Id;
        condition.SubmittedAt = now;
        await unitOfWork.Repository<FacilityActivity, Guid>().AddAsync(member.Did("badge.evidence", condition.Title, now));
        await inApp.QueueAsync(InAppNotificationEvents.BadgeEvidenceSubmitted(badge, condition, now));
        await unitOfWork.SaveChangesAsync();
        await inApp.PublishAsync();
        return Sent(await GetBadgesAsync(member));
    }

    public async Task<ServiceResult<FileDownload>> OpenCertificateAsync(PortalMember member, Guid id) =>
        await OpenAsync((await unitOfWork.Repository<Certificate, Guid>()
            .ListAllWithSpecAsync(CertificateWithSpecs.OfFacility(member.FacilityId, id))).Select(CertificateFile).SingleOrDefault());

    // ---- Guides and documents ------------------------------------------------------------------------------

    public async Task<ServiceResult<IReadOnlyList<PortalDocumentDto>>> GetDocumentsAsync(PortalMember member) =>
        ServiceResult<IReadOnlyList<PortalDocumentDto>>.Ok((await DocumentsAsync(member)).Select(d => new PortalDocumentDto
        {
            Id = d.Id,
            Title = LocalizedText.Pick(d.Title, d.TitleAr),
            KindName = LocalizedText.Pick(d.Kind.Name(), d.Kind.NameAr()),
            Number = d.Number,
            IssuedAt = d.IssuedAt,
            HasFile = d.SourceFileId is not null,
        }).ToList());

    public async Task<ServiceResult<FileDownload>> OpenDocumentAsync(PortalMember member, Guid id) =>
        await OpenAsync((await DocumentsAsync(member)).FirstOrDefault(d => d.Id == id)?.SourceFileId);

    public async Task<ServiceResult<FileDownload>> OpenManualAsync(PortalMember member) =>
        await OpenAsync((await unitOfWork.Repository<FacilityManual, Guid>().ListAllWithSpecAsync(ManualWithSpecs.OfFacility(member.FacilityId)))
            .FirstOrDefault(m => m.Status == ManualStatus.Ready)?.FileId);

    public async Task<ServiceResult<IReadOnlyList<PortalUnansweredDto>>> GetUnansweredAsync(PortalMember member) =>
        ServiceResult<IReadOnlyList<PortalUnansweredDto>>.Ok((await unitOfWork.Repository<UnansweredQuestion, Guid>()
                .ListAllWithSpecAsync(new UnansweredQuestionWithSpecs(member.FacilityId, Unanswered)))
            .Select(q => new PortalUnansweredDto { Question = q.Question, Count = q.Count, LastAskedAt = q.LastAskedAt }).ToList());

    // The institute's reports on the facility are for its managers; everyone sees the rest.
    private async Task<IReadOnlyList<Document>> DocumentsAsync(PortalMember member) =>
        (await unitOfWork.Repository<Document, Guid>().ListAllWithSpecAsync(new DocumentWithSpecs(
            new DocumentListFilter(null, DocumentStatus.Issued, null, member.FacilityId, null), new PaginationSpecification { PageSize = Documents })))
        .Where(d => member.Manages || !d.Kind.IsUploaded()).ToList();

    // ---- Training ------------------------------------------------------------------------------------------

    public async Task<ServiceResult<PortalTrainingDto>> GetTrainingAsync(PortalMember member)
    {
        var cohorts = await unitOfWork.Repository<Cohort, Guid>().ListAllWithSpecAsync(CohortWithSpecs.OfFacility(member.FacilityId));
        // An employee sees their own rows: the trainee registered with the same email as the account.
        var trainees = await unitOfWork.Repository<Enrollment, Guid>().ListAllWithSpecAsync(EnrollmentWithSpecs.OfFacility(
            member.FacilityId, member.OnlyDepartment, member.Role == FacilityRole.Employee ? member.Email.ToLowerInvariant() : null));
        var mine = trainees.Select(e => e.CohortId).ToHashSet();
        return ServiceResult<PortalTrainingDto>.Ok(new PortalTrainingDto
        {
            Cohorts = cohorts.Where(c => member.Role != FacilityRole.Employee || mine.Contains(c.Id)).OrderByDescending(c => c.StartDate).Select(c => new PortalCohortDto
            {
                Id = c.Id,
                Code = c.Code,
                Program = LocalizedText.Pick(c.Program!.Title, c.Program.TitleAr),
                Status = c.Status.ToString(),
                StartDate = c.StartDate,
                EndDate = c.EndDate,
                Location = LocalizedText.Pick(c.Location ?? string.Empty, c.LocationAr),
            }).ToList(),
            Trainees = trainees.Select(e => new PortalTraineeDto
            {
                Id = e.Id,
                CohortId = e.CohortId,
                PersonId = e.PersonId,
                Name = LocalizedText.Pick(e.Person!.FullName, e.Person.FullNameAr),
                DepartmentId = e.DepartmentId,
                Status = e.Status.ToString(),
            }).OrderBy(e => e.Name, StringComparer.CurrentCulture).ToList(),
        });
    }

    public async Task<ServiceResult<PortalTrainingDto>> SetTraineeDepartmentAsync(PortalMember member, Guid enrollmentId, SetTraineeDepartmentDto dto)
    {
        var enrollment = await unitOfWork.Repository<Enrollment, Guid>().GetByIdWithSpecAsync(EnrollmentWithSpecs.OfFacility(member.FacilityId, enrollmentId));
        if (enrollment is null)
            return Fail<PortalTrainingDto>("Enrollments.NotFound", 404);
        if (dto.DepartmentId is { } departmentId && await unitOfWork.Repository<FacilityDepartment, Guid>()
                .GetByIdWithSpecAsync(new FacilityDepartmentWithSpecs(member.FacilityId, departmentId)) is null)
            return Fail<PortalTrainingDto>("FacilityDepartments.NotFound", 400);

        enrollment.DepartmentId = dto.DepartmentId;
        await unitOfWork.SaveChangesAsync();
        logger.LogInformation("Trainee {EnrollmentId} placed in department {DepartmentId}", enrollmentId, dto.DepartmentId);
        return Saved(await GetTrainingAsync(member));
    }

    // ---- Payments ------------------------------------------------------------------------------------------

    public async Task<ServiceResult<PortalPaymentsDto>> GetPaymentsAsync(PortalMember member)
    {
        var facility = (await unitOfWork.Repository<Facility, Guid>().GetByIdAsync(member.FacilityId))!;
        var cohorts = await unitOfWork.Repository<Cohort, Guid>().ListAllWithSpecAsync(CohortWithSpecs.OfFacility(member.FacilityId));
        return ServiceResult<PortalPaymentsDto>.Ok(new PortalPaymentsDto
        {
            Payments = cohorts.Where(c => c.ContractAmount > 0 && (c.ContractPaid || c.Status != CohortStatus.Cancelled))
                .OrderByDescending(c => c.StartDate).Select(c => new PortalPaymentDto
                {
                    CohortId = c.Id,
                    Code = c.Code,
                    Program = LocalizedText.Pick(c.Program!.Title, c.Program.TitleAr),
                    StartDate = c.StartDate,
                    Amount = c.ContractAmount!.Value,
                    State = c.ContractPaid ? "Paid" : c.ContractReceiptAt is null ? "Due" : "Sent",
                    Reference = c.ContractPaymentRef ?? c.ContractReceiptRef,
                    SentAt = c.ContractReceiptAt,
                    PaidAt = c.ContractPaymentConfirmedAt,
                    Rejection = c.ContractPaid ? null : c.ContractReceiptRejection,
                    HasFile = c.ContractReceiptFileId is not null,
                }).ToList(),
            ContractNumber = facility.ContractNumber,
            ContractStartsOn = facility.ContractStartsOn,
            ContractEndsOn = facility.ContractEndsOn,
        });
    }

    public async Task<ServiceResult<PortalPaymentsDto>> SendReceiptAsync(PortalMember member, Guid cohortId, SendContractReceiptDto dto, Stream file, string fileName)
    {
        logger.LogInformation("User {UserId} sending a contract receipt for cohort {CohortId}", member.UserId, cohortId);
        var cohort = await LoadCohortAsync(member, cohortId);
        if (cohort is null)
            return Fail<PortalPaymentsDto>("Cohorts.NotFound", 404);
        if (cohort.ContractPaid)
            return Fail<PortalPaymentsDto>("Cohorts.ContractAlreadyPaid", 409);
        if (cohort.Status == CohortStatus.Cancelled || cohort.ContractAmount is not > 0)
            return Fail<PortalPaymentsDto>("Cohorts.NothingDue", 409);

        var stored = await files.UploadAsync(FileBucket.Receipts, file, fileName, member.UserId);
        if (!stored.Success)
            return stored.AsFailure<PortalPaymentsDto>();

        var now = Now;
        cohort.ContractReceiptFileId = stored.Data!.Id;
        cohort.ContractReceiptRef = dto.Reference.Trim();
        cohort.ContractReceiptAt = now;
        cohort.ContractReceiptRejection = null;
        cohort.RowVersion = Guid.NewGuid().ToByteArray();
        cohort.UpdatedAt = now;
        var facility = (await unitOfWork.Repository<Facility, Guid>().GetByIdAsync(member.FacilityId))!;
        await unitOfWork.Repository<FacilityActivity, Guid>().AddAsync(member.Did("payment.receipt", cohort.Code, now));
        await inApp.QueueAsync(InAppNotificationEvents.ContractReceiptSubmitted(cohort, facility, now));
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            return Fail<PortalPaymentsDto>("Common.ChangedConcurrently", 409);
        }
        await inApp.PublishAsync();
        return Sent(await GetPaymentsAsync(member));
    }

    public async Task<ServiceResult<FileDownload>> OpenReceiptAsync(PortalMember member, Guid cohortId) =>
        await OpenAsync((await LoadCohortAsync(member, cohortId))?.ContractReceiptFileId);

    private Task<Cohort?> LoadCohortAsync(PortalMember member, Guid id) =>
        unitOfWork.Repository<Cohort, Guid>().GetByIdWithSpecAsync(CohortWithSpecs.OfFacility(member.FacilityId, id));

    // --------------------------------------------------------------------------------------------------------

    private const string Accepted = "Accepted";

    // A badge close to its end asks for its evidence again: what was accepted before that no longer counts.
    private static string StateOf(Badge badge, BadgeCondition condition, DateTime now)
    {
        if (condition.SubmittedFileId is not null)
            return "Sent";
        var renewalOpens = badge.ExpiresAt?.AddDays(-PortalOverviewService.RenewalDays);
        var fresh = renewalOpens is null || now < renewalOpens || condition.CompletedAt >= renewalOpens;
        return condition.CompletedAt is not null && fresh ? Accepted : "Missing";
    }

    private static Guid? CertificateFile(Certificate certificate) => certificate.Status == CertificateStatus.Issued
        ? certificate.Versions.FirstOrDefault(v => v.Number == certificate.CurrentVersion)?.PdfFileId
        : null;

    private async Task<ServiceResult<FileDownload>> OpenAsync(Guid? fileId) =>
        fileId is { } id && await files.OpenTrustedAsync(id) is { } download
            ? ServiceResult<FileDownload>.Ok(download)
            : ServiceResult<FileDownload>.NotFound(localizer["Files.NotFound"], "Files.NotFound");

    private ServiceResult<T> Sent<T>(ServiceResult<T> result) => ServiceResult<T>.Ok(result.Data!, localizer["Portal.Sent"]);

    private ServiceResult<T> Saved<T>(ServiceResult<T> result) => ServiceResult<T>.Ok(result.Data!, localizer["Records.Updated"]);

    private ServiceResult<T> Fail<T>(string key, int statusCode)
    {
        logger.LogWarning("Portal action refused: {Code}", key);
        return ServiceResult<T>.Fail(localizer[key], key, statusCode);
    }
}
