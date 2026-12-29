using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.AssessmentSpecifications;
using Aiaetar.Repository.Specifications.FacilitySpecifications;
using Aiaetar.Repository.Specifications.FileSpecifications;
using Aiaetar.Repository.Specifications.IdentitySpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AssessmentService.Dtos;
using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Services.FacilityService;
using Aiaetar.Services.Services.FileService.Dtos;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Services.StepUpService;

namespace Aiaetar.Services.Services.AssessmentService;

public class AssessmentService(
    IUnitOfWork unitOfWork,
    IStepUpService stepUp,
    IInAppNotificationService inApp,
    IPdfRenderer renderer,
    IReportLogos reportLogos,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<AssessmentService> logger) : IAssessmentService
{
    private const string SerialKind = "FAR";

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;
    private DateOnly Today => DateOnly.FromDateTime(CairoTime.FromUtc(Now));

    public async Task<ServiceResult<PaginatedResultDto<AssessmentProfileDto>>> GetAllAsync(AssessmentQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var status = Enum.TryParse<AssessmentStatus>(query.Status, ignoreCase: true, out var parsed) ? parsed : (AssessmentStatus?)null;
        var spec = new FacilityAssessmentWithSpecs(new AssessmentListFilter(query.FacilityId, status, query.Search?.Trim()), paging);
        var repo = unitOfWork.Repository<FacilityAssessment, Guid>();

        var assessments = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<AssessmentProfileDto>>.Ok(new PaginatedResultDto<AssessmentProfileDto>(
            assessments.Select(a => a.ToProfileDto()).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<AssessmentDetailsDto>> GetDetailsAsync(Guid callerId, Guid id) =>
        await LoadAsync(id) is { } assessment ? await OkAsync(callerId, assessment) : NotFound(id);

    public async Task<ServiceResult<AssessmentDetailsDto>> CreateAsync(Guid callerId, CreateAssessmentDto dto)
    {
        logger.LogInformation("User {CallerId} opening an assessment for facility {FacilityId}", callerId, dto.FacilityId);
        var facility = await unitOfWork.Repository<Facility, Guid>().GetByIdWithSpecAsync(new FacilityWithSpecs(dto.FacilityId));
        if (facility is null)
            return Fail("Facilities.NotFound", 404);
        if (!facility.IsActive)
            return Fail("Assessments.FacilityInactive", 400);

        var now = Now;
        FacilityAssessment assessment;
        // The number and the assessment commit together, so a failed save doesn't leave a gap in the register.
        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            var serial = await unitOfWork.NextDocumentSerialAsync(SerialKind, Today.Year);
            assessment = new FacilityAssessment
            {
                FacilityId = facility.Id,
                Number = $"{SerialKind}-{Today.Year}-{serial:000}",
                Type = Enum.Parse<AssessmentType>(dto.Type, ignoreCase: true),
                Stage = Enum.Parse<ProjectStage>(dto.Stage, ignoreCase: true),
                AuditDate = dto.AuditDate,
                LeadAuditor = dto.LeadAuditor.Trim(),
                CreatedById = callerId,
                CreatedAt = now,
                UpdatedAt = now,
            };
            await unitOfWork.Repository<FacilityAssessment, Guid>().AddAsync(assessment);
            await unitOfWork.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        logger.LogInformation("Assessment {Number} opened", assessment.Number);
        assessment = (await LoadAsync(assessment.Id))!;
        return ServiceResult<AssessmentDetailsDto>.Created(await DetailsAsync(callerId, assessment), localizer["Assessments.Created", assessment.Number]);
    }

    public async Task<ServiceResult<AssessmentDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdateAssessmentDto dto)
    {
        var assessment = await LoadAsync(id);
        if (assessment is null)
            return NotFound(id);
        if (assessment.Status != AssessmentStatus.Draft)
            return Fail("Assessments.NotDraft", 409);

        if (dto.Type is not null)
            assessment.Type = Enum.Parse<AssessmentType>(dto.Type, ignoreCase: true);
        if (dto.Stage is not null)
            assessment.Stage = Enum.Parse<ProjectStage>(dto.Stage, ignoreCase: true);
        assessment.AuditDate = dto.AuditDate ?? assessment.AuditDate;
        assessment.LeadAuditor = dto.LeadAuditor?.Trim() ?? assessment.LeadAuditor;
        assessment.Revision = dto.Revision ?? assessment.Revision;
        assessment.Owner = Merge(dto.Owner, assessment.Owner);
        assessment.Operator = Merge(dto.Operator, assessment.Operator);
        assessment.FacilitiesManager = Merge(dto.FacilitiesManager, assessment.FacilitiesManager);
        assessment.Conclusion = Merge(dto.Conclusion, assessment.Conclusion);
        assessment.Standards = dto.Standards?.Distinct().ToList() ?? assessment.Standards;
        assessment.ExcludedAreas = dto.ExcludedAreas?.ToDictionary(a => a.Key, a => a.Value.Trim()) ?? assessment.ExcludedAreas;
        assessment.Plan = dto.Plan?
            .Select(p => new AssessmentPlanRow { Position = p.Position, Responsible = Merge(p.Responsible, null), DueOn = p.DueOn })
            .ToList() ?? assessment.Plan;

        return await SaveAsync(callerId, assessment, "Assessments.Saved");
    }

    public async Task<ServiceResult<AssessmentDetailsDto>> AnswerItemsAsync(Guid callerId, Guid id, AnswerItemsDto dto)
    {
        var assessment = await LoadAsync(id);
        if (assessment is null)
            return NotFound(id);
        if (assessment.Status != AssessmentStatus.Draft)
            return Fail("Assessments.NotDraft", 409);

        var files = dto.Items.Select(i => i.EvidenceFileId).OfType<Guid>().Distinct().ToList();
        if (files.Count > 0 && await unitOfWork.Repository<StoredFile, Guid>().CountWithSpecAsync(StoredFileWithSpecs.ByIds(files)) != files.Count)
            return Fail("Files.NotFound", 400);

        var answers = assessment.Items.ToDictionary(i => i.Position);
        foreach (var answer in dto.Items)
        {
            if (!answers.TryGetValue(answer.Position, out var item))
            {
                item = new AssessmentItem { AssessmentId = id, Position = answer.Position };
                assessment.Items.Add(item);
            }

            item.Result = answer.Result is null ? null : Enum.Parse<ItemResult>(answer.Result, ignoreCase: true);
            item.Note = Merge(answer.Note, null);
            item.EvidenceFileId = answer.EvidenceFileId;
        }

        // The answers are their own rows, so two auditors working on different groups never overwrite each other.
        return await SaveAsync(callerId, assessment, "Assessments.Saved", signing: false);
    }

    public async Task<ServiceResult<AssessmentDetailsDto>> SubmitAsync(Guid callerId, Guid id)
    {
        var assessment = await LoadAsync(id);
        if (assessment is null)
            return NotFound(id);
        if (assessment.Status != AssessmentStatus.Draft)
            return Fail("Assessments.NotDraft", 409);

        var score = AssessmentScoring.Calculate(assessment.Items);
        if (score.Unreviewed > 0)
            return Fail("Assessments.ItemsUnreviewed", 409, score.Unreviewed);

        // A critical item can't be waved away: "not applicable" needs the reason in its note.
        var unexplained = assessment.Items.Count(i => i.Result == ItemResult.NotApplicable && i.Note is null && AssessmentCatalog.Items[i.Position - 1].Critical);
        if (unexplained > 0)
            return Fail("Assessments.CriticalNeedsReason", 409, unexplained);

        var recorded = assessment.Findings.Select(f => f.ItemPosition).ToHashSet();
        var missing = assessment.Items.Where(i => i.Result == ItemResult.Unmet && !recorded.Contains(i.Position)).Select(i => i.Position).Order().ToList();
        if (missing.Count > 0)
            return Fail("Assessments.FindingsMissing", 409, string.Join(LocalizedText.IsArabic ? "، " : ", ", missing.Select(p => p.ToString("000"))));

        assessment.Status = AssessmentStatus.PendingReview;
        assessment.SubmittedById = callerId;
        assessment.SubmittedAt = Now;
        assessment.ReturnReason = null;
        logger.LogInformation("Assessment {Number} submitted by {CallerId}: {Verdict}", assessment.Number, callerId, score.Verdict);
        return await SignAsync(callerId, assessment, "Assessments.Submitted", InAppNotificationEvents.AssessmentSubmitted(assessment));
    }

    public async Task<ServiceResult<AssessmentDetailsDto>> ReviewAsync(Guid callerId, Guid id)
    {
        var assessment = await LoadAsync(id);
        if (assessment is null)
            return NotFound(id);
        if (assessment.Status != AssessmentStatus.PendingReview)
            return Fail("Assessments.NotPendingReview", 409);
        if (assessment.IsAuditor(callerId))
            return Fail("Assessments.SelfApproval", 403);

        assessment.Status = AssessmentStatus.PendingApproval;
        assessment.ReviewedById = callerId;
        assessment.ReviewedAt = Now;
        return await SignAsync(callerId, assessment, "Assessments.Reviewed", InAppNotificationEvents.AssessmentReviewed(assessment));
    }

    public async Task<ServiceResult<AssessmentDetailsDto>> ApproveAsync(Guid callerId, Guid id, ApproveAssessmentDto dto)
    {
        logger.LogInformation("User {CallerId} approving assessment {AssessmentId}", callerId, id);
        var assessment = await LoadAsync(id);
        if (assessment is null)
            return NotFound(id);
        if (assessment.Status != AssessmentStatus.PendingApproval)
            return Fail("Assessments.NotPendingApproval", 409);
        if (assessment.IsAuditor(callerId))
            return Fail("Assessments.SelfApproval", 403);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<AssessmentDetailsDto>();

        assessment.Status = AssessmentStatus.Approved;
        assessment.ApprovedById = callerId;
        assessment.ApprovedAt = Now;
        return await SaveAsync(callerId, assessment, "Assessments.Approved");
    }

    public async Task<ServiceResult<AssessmentDetailsDto>> ReturnAsync(Guid callerId, Guid id, ReturnAssessmentDto dto)
    {
        var assessment = await LoadAsync(id);
        if (assessment is null)
            return NotFound(id);
        if (assessment.Status is not (AssessmentStatus.PendingReview or AssessmentStatus.PendingApproval))
            return Fail("Assessments.NotPendingReview", 409);

        var submittedBy = assessment.SubmittedById;
        assessment.Status = AssessmentStatus.Draft;
        assessment.ReturnReason = dto.Reason.Trim();
        assessment.SubmittedById = assessment.ReviewedById = null;
        assessment.SubmittedAt = assessment.ReviewedAt = null;
        return await SignAsync(callerId, assessment, "Assessments.Returned",
            submittedBy is { } auditor && auditor != callerId ? InAppNotificationEvents.AssessmentReturned(assessment, auditor, Now) : null);
    }

    public async Task<ServiceResult<AssessmentDetailsDto>> AddFollowUpAsync(Guid callerId, Guid id, CreateFollowUpDto dto)
    {
        var assessment = await LoadAsync(id);
        if (assessment is null)
            return NotFound(id);

        assessment.FollowUps.Add(new AssessmentFollowUp
        {
            AssessmentId = id,
            Kind = Enum.Parse<FollowUpKind>(dto.Kind, ignoreCase: true),
            DueOn = dto.DueOn,
            Note = Merge(dto.Note, null),
        });
        return await SaveAsync(callerId, assessment, "Assessments.FollowUpAdded", signing: false);
    }

    public async Task<ServiceResult<AssessmentDetailsDto>> CompleteFollowUpAsync(Guid callerId, Guid id, Guid followUpId)
    {
        var assessment = await LoadAsync(id);
        if (assessment is null)
            return NotFound(id);
        if (assessment.FollowUps.FirstOrDefault(f => f.Id == followUpId) is not { } followUp)
            return Fail("Assessments.FollowUpNotFound", 404);

        followUp.DoneAt ??= Now;
        return await SaveAsync(callerId, assessment, "Assessments.FollowUpDone", signing: false);
    }

    public async Task<ServiceResult<FileDownload>> GetReportAsync(Guid callerId, Guid id)
    {
        var assessment = await LoadAsync(id);
        if (assessment is null)
            return NotFound(id).AsFailure<FileDownload>();

        var pdf = await renderer.RenderAsync(AssessmentReportHtmlBuilder.Build(assessment, await NamesAsync(assessment), Today, await reportLogos.ForAsync(assessment.Facility)));
        logger.LogInformation("Rendered the report of assessment {Number}", assessment.Number);
        return ServiceResult<FileDownload>.Ok(new FileDownload(new MemoryStream(pdf), "application/pdf", $"{assessment.Number}.pdf"));
    }

    public async Task<ServiceResult> DeleteAsync(Guid id)
    {
        var assessment = await unitOfWork.Repository<FacilityAssessment, Guid>().GetByIdAsync(id);
        return await unitOfWork.DeleteAsync(assessment, "Assessments.NotFound", localizer, assessment?.Status == AssessmentStatus.Draft);
    }

    private async Task<ServiceResult<AssessmentDetailsDto>> SignAsync(
        Guid callerId, FacilityAssessment assessment, string messageKey, InAppNotificationRequest? notification)
    {
        if (notification is not null)
            await inApp.QueueAsync(notification);
        var result = await SaveAsync(callerId, assessment, messageKey);
        if (result.Success)
            await inApp.PublishAsync();
        return result;
    }

    // signing: a change to the assessment row itself, which loses against another one saved since it was read.
    private async Task<ServiceResult<AssessmentDetailsDto>> SaveAsync(Guid callerId, FacilityAssessment assessment, string messageKey, bool signing = true)
    {
        assessment.UpdatedAt = Now;
        if (signing)
            assessment.RowVersion = Guid.NewGuid().ToByteArray();
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        // Two saves of the same assessment, or two first answers to the same item.
        catch (DbUpdateException exception)
        {
            unitOfWork.ClearTracking();
            logger.LogWarning(exception, "Assessment {AssessmentId} changed while it was being saved", assessment.Id);
            return Fail("Common.ChangedConcurrently", 409);
        }

        return await OkAsync(callerId, assessment, messageKey);
    }

    private Task<FacilityAssessment?> LoadAsync(Guid id) =>
        unitOfWork.Repository<FacilityAssessment, Guid>().GetByIdWithSpecAsync(new FacilityAssessmentWithSpecs(id));

    private async Task<Dictionary<Guid, string>> NamesAsync(FacilityAssessment assessment)
    {
        var ids = new[] { assessment.SubmittedById, assessment.ReviewedById, assessment.ApprovedById }.OfType<Guid>().Distinct().ToList();
        return ids.Count == 0
            ? []
            : (await unitOfWork.Repository<User, Guid>().ListAllWithSpecAsync(UserWithSpecs.ByIds(ids)))
                .ToDictionary(u => u.Id, u => LocalizedText.Pick(u.FullName, u.FullNameAr));
    }

    private async Task<AssessmentDetailsDto> DetailsAsync(Guid callerId, FacilityAssessment assessment) =>
        assessment.ToDetailsDto(callerId, await NamesAsync(assessment), Today);

    private async Task<ServiceResult<AssessmentDetailsDto>> OkAsync(Guid callerId, FacilityAssessment assessment, string? messageKey = null) =>
        ServiceResult<AssessmentDetailsDto>.Ok(await DetailsAsync(callerId, assessment), messageKey is null ? "Success" : localizer[messageKey, assessment.Number]);

    // Left out keeps the value; empty clears it.
    private static string? Merge(string? sent, string? current) => sent is null ? current : sent.Trim() is { Length: > 0 } text ? text : null;

    private ServiceResult<AssessmentDetailsDto> NotFound(Guid id)
    {
        logger.LogWarning("Assessment {AssessmentId} not found", id);
        return ServiceResult<AssessmentDetailsDto>.NotFound(localizer["Assessments.NotFound"], "Assessments.NotFound");
    }

    private ServiceResult<AssessmentDetailsDto> Fail(string key, int statusCode, params object[] arguments) =>
        ServiceResult<AssessmentDetailsDto>.Fail(localizer[key, arguments], key, statusCode);
}
