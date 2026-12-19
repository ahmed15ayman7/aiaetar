using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;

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
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Repository.Specifications.PeopleSpecifications;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.FileService;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.ProgramService.Dtos;
using Aiaetar.Services.Services.StepUpService;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.Services.Services.IntegrationService.Webhooks;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.ProgramService;

public class EnrollmentService(
    IUnitOfWork unitOfWork,
    IStepUpService stepUp,
    IFileService fileService,
    INotificationService notifications,
    IInAppNotificationService inApp,
    IOptions<UrlSettings> urls,
    [FromKeyedServices(DataEnvironment.DataCache)] IDistributedCache cache,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    IWebhookOutbox webhooks,
    ILogger<EnrollmentService> logger) : IEnrollmentService
{
    public const int MaxBulk = 200;

    // Scope: the trainee's upload link lasts 14 days.
    public static readonly TimeSpan ReceiptLinkLifetime = TimeSpan.FromDays(14);

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<PaginatedResultDto<EnrollmentProfileDto>>> GetAllAsync(EnrollmentQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var spec = new EnrollmentWithSpecs(new EnrollmentListFilter(
            query.CohortId,
            query.PersonId,
            query.PaymentStatus is null ? null : Enum.Parse<PaymentStatus>(query.PaymentStatus, true),
            query.CohortType is null ? null : Enum.Parse<CohortType>(query.CohortType, true),
            query.Status is null ? null : Enum.Parse<EnrollmentStatus>(query.Status, true),
            query.HasDiscountOnly), paging);
        var repo = unitOfWork.Repository<Enrollment, Guid>();
        var items = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);

        return ServiceResult<PaginatedResultDto<EnrollmentProfileDto>>.Ok(new PaginatedResultDto<EnrollmentProfileDto>(
            items.Select(e => e.ToProfileDto()).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<EnrollmentDetailsDto>> GetDetailsAsync(Guid id)
    {
        var enrollment = await LoadAsync(id);
        return enrollment is null ? NotFound(id) : ServiceResult<EnrollmentDetailsDto>.Ok(enrollment.ToDetailsDto());
    }

    public async Task<ServiceResult<EnrollmentDetailsDto>> RegisterAsync(Guid callerId, Guid cohortId, CreateEnrollmentDto dto)
    {
        logger.LogInformation("User {CallerId} registering person {PersonId} in cohort {CohortId}", callerId, dto.PersonId, cohortId);
        var cohort = await unitOfWork.Repository<Cohort, Guid>().GetByIdWithSpecAsync(new CohortWithSpecs(cohortId));
        if (cohort is null)
            return Fail(localizer["Cohorts.NotFound"], "Cohorts.NotFound", 404);

        if (cohort.Status is CohortStatus.Completed or CohortStatus.Cancelled)
            return Fail(localizer["Enrollments.CohortClosed"], "Enrollments.CohortClosed", 409);

        var person = await unitOfWork.Repository<Person, Guid>().GetByIdWithSpecAsync(new PersonWithSpecs(dto.PersonId));
        if (person is null)
            return Fail(localizer["People.NotFound"], "People.NotFound", 404);

        var existing = await unitOfWork.Repository<Enrollment, Guid>()
            .GetByIdWithSpecAsync(EnrollmentWithSpecs.ForCohortAndPerson(cohortId, dto.PersonId));
        if (existing is not null)
        {
            logger.LogWarning("Person {PersonId} is already registered in cohort {CohortId}", dto.PersonId, cohortId);
            var duplicate = Fail(localizer["Enrollments.AlreadyRegistered"], "Enrollments.AlreadyRegistered", 409);
            duplicate.Data = (await LoadAsync(existing.Id))!.ToDetailsDto();
            return duplicate;
        }

        if (cohort.Capacity is { } capacity
            && await unitOfWork.Repository<Enrollment, Guid>().CountWithSpecAsync(EnrollmentWithSpecs.ForCohorts([cohortId])) >= capacity)
            return Fail(localizer["Enrollments.CohortFull"], "Enrollments.CohortFull", 409);

        var contract = cohort.Type == CohortType.Contract;
        if (contract && dto.DiscountAmount > 0)
            return Fail(localizer["Enrollments.NoDiscountInContract"], "Enrollments.NoDiscountInContract");

        var fee = cohort.EffectiveFee();
        if (dto.DiscountAmount > fee)
            return Fail(localizer["Enrollments.DiscountExceedsFee", fee], "Enrollments.DiscountExceedsFee");

        var now = Now;
        var enrollment = new Enrollment
        {
            CohortId = cohortId,
            PersonId = dto.PersonId,
            Fee = fee,
            DiscountAmount = dto.DiscountAmount,
            DiscountReason = dto.DiscountAmount > 0 ? dto.DiscountReason?.Trim() : null,
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
        };

        // Joining a contract cohort the facility already paid for means this person is paid too.
        if (contract && cohort.ContractPaid)
        {
            enrollment.PaymentStatus = PaymentStatus.Confirmed;
            enrollment.PaidAmount = 0;
            enrollment.PaymentDecidedById = cohort.ContractPaymentConfirmedById;
            enrollment.PaymentDecidedAt = now;
        }

        // Registering makes them a trainee; saved with the enrollment in one SaveChanges.
        if (person.Roles.All(r => r.Role != PersonRoleType.Trainee))
            person.Roles.Add(new PersonRole { Role = PersonRoleType.Trainee, CreatedAt = now, UpdatedAt = now });

        // Scope: the registration email carries the trainee's private receipt link (open cohorts); contract cohorts get
        // the confirmation without the payment part. Both are saved with the enrollment.
        var link = contract ? ((string Url, DateTime ExpiresAt)?)null : IssueReceiptLink(enrollment);
        await notifications.QueueRegistrationAsync(enrollment, cohort, person, link?.Url, link?.ExpiresAt);

        await unitOfWork.Repository<Enrollment, Guid>().AddAsync(enrollment);
        await unitOfWork.SaveChangesAsync();
        await ProgramService.InvalidatePublicCatalogAsync(cache); // seats left changed

        return ServiceResult<EnrollmentDetailsDto>.Created((await LoadAsync(enrollment.Id))!.ToDetailsDto(), localizer["Enrollments.Created"]);
    }

    public async Task<ServiceResult<EnrollmentDetailsDto>> UpdateDiscountAsync(Guid id, UpdateDiscountDto dto)
    {
        logger.LogInformation("Changing the discount of enrollment {EnrollmentId}", id);
        var enrollment = await LoadAsync(id);
        if (enrollment is null)
            return NotFound(id);

        if (enrollment.PaymentStatus is PaymentStatus.ReceiptSubmitted or PaymentStatus.Confirmed)
            return Fail(localizer["Enrollments.PaymentInProgress"], "Enrollments.PaymentInProgress", 409);

        if (enrollment.Cohort!.Type == CohortType.Contract && dto.DiscountAmount > 0)
            return Fail(localizer["Enrollments.NoDiscountInContract"], "Enrollments.NoDiscountInContract");

        if (dto.DiscountAmount > enrollment.Fee)
            return Fail(localizer["Enrollments.DiscountExceedsFee", enrollment.Fee], "Enrollments.DiscountExceedsFee");

        enrollment.DiscountAmount = dto.DiscountAmount;
        enrollment.DiscountReason = dto.DiscountAmount > 0 ? dto.DiscountReason?.Trim() : null;
        return await SaveAsync(enrollment, localizer["Enrollments.Updated"]);
    }

    public async Task<ServiceResult<EnrollmentDetailsDto>> SubmitReceiptAsync(Guid callerId, Guid id, SubmitReceiptDto dto, ReceiptUpload? receipt)
    {
        logger.LogInformation("User {CallerId} recording a transfer receipt for enrollment {EnrollmentId}", callerId, id);
        var enrollment = await LoadAsync(id);
        if (enrollment is null)
            return NotFound(id);

        if (ReceiptBlocker(enrollment) is { } blocker)
            return Fail(localizer[blocker.Code], blocker.Code, blocker.Status);

        var applied = await ApplyReceiptAsync(enrollment, dto, receipt, callerId);
        if (!applied.Success)
            return applied.AsFailure<EnrollmentDetailsDto>();

        // Someone has to confirm the transfer: the bell tells whoever holds payments.confirm.
        await inApp.QueueAsync(InAppNotificationEvents.ReceiptSubmitted(enrollment, callerId));
        return await SaveAsync(enrollment, localizer["Enrollments.ReceiptRecorded"]);
    }

    public async Task<ServiceResult<ReceiptLinkDto>> CreateReceiptLinkAsync(Guid callerId, Guid id)
    {
        var enrollment = await LoadAsync(id);
        if (enrollment is null)
        {
            logger.LogWarning("Enrollment {EnrollmentId} not found", id);
            return ServiceResult<ReceiptLinkDto>.NotFound(localizer["Enrollments.NotFound"], "Enrollments.NotFound");
        }

        if (enrollment.Cohort!.Type == CohortType.Contract)
            return ServiceResult<ReceiptLinkDto>.Fail(localizer["Enrollments.PaidByFacility"], "Enrollments.PaidByFacility");
        if (enrollment.Status == EnrollmentStatus.Withdrawn)
            return ServiceResult<ReceiptLinkDto>.Conflict(localizer["Enrollments.Withdrawn"], "Enrollments.Withdrawn");
        if (enrollment.PaymentStatus == PaymentStatus.Confirmed)
            return ServiceResult<ReceiptLinkDto>.Conflict(localizer["Enrollments.AlreadyPaid"], "Enrollments.AlreadyPaid");

        var (url, expiresAt) = IssueReceiptLink(enrollment);
        var saved = await SaveAsync(enrollment, string.Empty);
        if (!saved.Success)
            return saved.AsFailure<ReceiptLinkDto>();

        logger.LogInformation("User {CallerId} made a receipt link for enrollment {EnrollmentId}", callerId, id);
        return ServiceResult<ReceiptLinkDto>.Ok(new ReceiptLinkDto { Url = url, ExpiresAt = expiresAt }, localizer["Enrollments.ReceiptLinkCreated"]);
    }

    public async Task<ServiceResult<PublicReceiptDto>> GetPublicReceiptAsync(string token)
    {
        var enrollment = await LoadByReceiptLinkAsync(token);
        return enrollment is null
            ? ServiceResult<PublicReceiptDto>.NotFound(localizer["Enrollments.ReceiptLinkInvalid"], "Enrollments.ReceiptLinkInvalid")
            : ServiceResult<PublicReceiptDto>.Ok(ToPublicDto(enrollment));
    }

    public async Task<ServiceResult<PublicReceiptDto>> SubmitPublicReceiptAsync(string token, SubmitReceiptDto dto, ReceiptUpload receipt)
    {
        var enrollment = await LoadByReceiptLinkAsync(token);
        if (enrollment is null)
            return ServiceResult<PublicReceiptDto>.NotFound(localizer["Enrollments.ReceiptLinkInvalid"], "Enrollments.ReceiptLinkInvalid");

        if (ReceiptBlocker(enrollment) is { } blocker)
            return ServiceResult<PublicReceiptDto>.Fail(localizer[blocker.Code], blocker.Code, blocker.Status);

        var applied = await ApplyReceiptAsync(enrollment, dto, receipt, submittedById: null);
        if (!applied.Success)
            return applied.AsFailure<PublicReceiptDto>();

        var saved = await SaveAsync(enrollment, string.Empty);
        if (!saved.Success)
            return saved.AsFailure<PublicReceiptDto>();

        logger.LogInformation("Trainee uploaded a receipt for enrollment {EnrollmentId} through their link", enrollment.Id);
        return ServiceResult<PublicReceiptDto>.Ok(ToPublicDto(enrollment), localizer["Enrollments.ReceiptReceived"]);
    }

    public async Task<ServiceResult<EnrollmentDetailsDto>> ConfirmPaymentAsync(Guid callerId, Guid id, ConfirmPaymentDto dto)
    {
        logger.LogInformation("User {CallerId} confirming the payment of enrollment {EnrollmentId}", callerId, id);
        var enrollment = await LoadAsync(id);
        if (enrollment is null)
            return NotFound(id);

        if (enrollment.PaymentStatus != PaymentStatus.ReceiptSubmitted)
            return Fail(localizer["Enrollments.NoReceiptToDecide"], "Enrollments.NoReceiptToDecide", 409);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<EnrollmentDetailsDto>();

        Decide(enrollment, PaymentStatus.Confirmed, callerId, reason: null);
        await notifications.QueuePaymentConfirmedAsync(enrollment);
        return await SaveAsync(enrollment, localizer["Enrollments.PaymentConfirmed"]);
    }

    public async Task<ServiceResult<EnrollmentDetailsDto>> RejectPaymentAsync(Guid callerId, Guid id, RejectPaymentDto dto)
    {
        logger.LogInformation("User {CallerId} rejecting the payment of enrollment {EnrollmentId}", callerId, id);
        var enrollment = await LoadAsync(id);
        if (enrollment is null)
            return NotFound(id);

        if (enrollment.PaymentStatus != PaymentStatus.ReceiptSubmitted)
            return Fail(localizer["Enrollments.NoReceiptToDecide"], "Enrollments.NoReceiptToDecide", 409);

        Decide(enrollment, PaymentStatus.Rejected, callerId, dto.Reason.Trim());
        enrollment.PaidAmount = null;

        // Scope: the trainee gets the reason and a fresh upload link (which replaces any earlier one).
        var (url, expiresAt) = IssueReceiptLink(enrollment);
        await notifications.QueuePaymentRejectedAsync(enrollment, url, expiresAt);
        return await SaveAsync(enrollment, localizer["Enrollments.PaymentRejected"]);
    }

    public async Task<ServiceResult<BulkConfirmResultDto>> PreviewBulkConfirmAsync(BulkPreviewDto dto)
    {
        var enrollments = await LoadManyAsync(dto.EnrollmentIds);
        return ServiceResult<BulkConfirmResultDto>.Ok(Summarize(dto.EnrollmentIds, enrollments, preview: true));
    }

    public async Task<ServiceResult<BulkConfirmResultDto>> BulkConfirmAsync(Guid callerId, BulkConfirmPaymentsDto dto)
    {
        logger.LogInformation("User {CallerId} bulk-confirming {Count} payments", callerId, dto.EnrollmentIds.Count);

        // One code for the whole batch (scope).
        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<BulkConfirmResultDto>();

        var enrollments = await LoadManyAsync(dto.EnrollmentIds);
        var result = Summarize(dto.EnrollmentIds, enrollments, preview: false);
        var now = Now;
        var repo = unitOfWork.Repository<Enrollment, Guid>();
        foreach (var item in result.Items.Where(i => i.ReasonCode is null))
        {
            // Attach only what changes: a concurrent edit to a skipped item can't fail the batch. The RowVersion as
            // read becomes the original value, so a concurrent change to a confirmed item still does.
            var enrollment = enrollments[item.EnrollmentId];
            repo.Update(enrollment);
            Decide(enrollment, PaymentStatus.Confirmed, callerId, reason: null);
            enrollment.UpdatedAt = now;
            enrollment.RowVersion = Guid.NewGuid().ToByteArray();
        }

        // The "payment received" emails, from a read-only copy with person and program (one query), saved together
        // with the confirmations.
        var confirmedIds = result.Items.Where(i => i.ReasonCode is null).Select(i => i.EnrollmentId).ToList();
        if (confirmedIds.Count > 0)
        {
            foreach (var details in await repo.ListAllWithSpecAsync(EnrollmentWithSpecs.ByIdsWithDetails(confirmedIds)))
            {
                details.PaymentDecidedAt = now;
                await notifications.QueuePaymentConfirmedAsync(details);
            }
        }

        try
        {
            await unitOfWork.SaveChangesAsync(); // one SaveChanges: all confirmed, or none
        }
        catch (DbUpdateConcurrencyException)
        {
            logger.LogWarning("Bulk confirmation hit a concurrent change; nothing was confirmed");
            return ServiceResult<BulkConfirmResultDto>.Conflict(localizer["Common.ChangedConcurrently"], "Common.ChangedConcurrently");
        }

        logger.LogInformation("Bulk confirmation by {CallerId}: {Confirmed} confirmed, {Skipped} skipped", callerId, result.ConfirmedCount, result.SkippedCount);
        return ServiceResult<BulkConfirmResultDto>.Ok(result, localizer["Enrollments.BulkConfirmed", result.ConfirmedCount]);
    }

    public async Task<ServiceResult<EnrollmentDetailsDto>> CompleteAsync(Guid id)
    {
        logger.LogInformation("Marking enrollment {EnrollmentId} completed", id);
        var enrollment = await LoadAsync(id);
        if (enrollment is null)
            return NotFound(id);

        if (enrollment.Status != EnrollmentStatus.Registered)
            return Fail(localizer["Enrollments.NotRegistered"], "Enrollments.NotRegistered", 409);

        enrollment.Status = EnrollmentStatus.Completed;
        enrollment.CompletedAt = Now;
        // The identifiers only: a partner that needs the person's details reads them through the API, by scope.
        await webhooks.EnqueueAsync(WebhookEvents.EnrollmentCompleted, new
        {
            enrollmentId = enrollment.Id,
            programCode = enrollment.Cohort?.Program?.Code,
            completedAt = enrollment.CompletedAt,
        }, enrollment.CompletedAt!.Value);
        return await SaveAsync(enrollment, localizer["Enrollments.Updated"]);
    }

    public async Task<ServiceResult<EnrollmentDetailsDto>> WithdrawAsync(Guid id)
    {
        logger.LogInformation("Withdrawing enrollment {EnrollmentId}", id);
        var enrollment = await LoadAsync(id);
        if (enrollment is null)
            return NotFound(id);

        if (enrollment.Status != EnrollmentStatus.Registered)
            return Fail(localizer["Enrollments.NotRegistered"], "Enrollments.NotRegistered", 409);

        enrollment.Status = EnrollmentStatus.Withdrawn;
        var result = await SaveAsync(enrollment, localizer["Enrollments.Updated"]);
        await ProgramService.InvalidatePublicCatalogAsync(cache); // a seat freed up
        return result;
    }

    // Why a receipt can't be recorded for this enrollment now, or null.
    private static (string Code, int Status)? ReceiptBlocker(Enrollment enrollment) => enrollment switch
    {
        { Cohort.Type: CohortType.Contract } => ("Enrollments.PaidByFacility", 400),
        { Status: EnrollmentStatus.Withdrawn } => ("Enrollments.Withdrawn", 409),
        { PaymentStatus: PaymentStatus.ReceiptSubmitted or PaymentStatus.Confirmed } => ("Enrollments.ReceiptAlreadyIn", 409),
        _ => null,
    };

    // Stages the file (if any) and records the receipt on the tracked enrollment; the caller saves both together.
    private async Task<ServiceResult> ApplyReceiptAsync(Enrollment enrollment, SubmitReceiptDto dto, ReceiptUpload? receipt, Guid? submittedById)
    {
        if (receipt is not null)
        {
            var staged = await fileService.StageUploadAsync(FileBucket.Receipts, receipt.Content, receipt.FileName, submittedById);
            if (!staged.Success)
                return staged.AsFailure();
            enrollment.ReceiptFileId = staged.Data!.Id;
        }

        enrollment.PaymentStatus = PaymentStatus.ReceiptSubmitted;
        enrollment.PaymentRef = dto.PaymentRef.Trim();
        enrollment.PaidAmount = dto.PaidAmount;
        enrollment.ReceiptSubmittedAt = Now;
        enrollment.ReceiptSubmittedById = submittedById;
        enrollment.PaymentRejectionReason = null;
        return ServiceResult.Ok();
    }

    // A link that exists, hasn't expired, and whose payment isn't confirmed yet (scope: valid until either).
    private async Task<Enrollment?> LoadByReceiptLinkAsync(string token)
    {
        if (string.IsNullOrWhiteSpace(token) || token.Length > 64)
            return null;
        var enrollment = await unitOfWork.Repository<Enrollment, Guid>().GetByIdWithSpecAsync(EnrollmentWithSpecs.ByReceiptLink(HashToken(token)));
        if (enrollment is null || enrollment.ReceiptLinkExpiresAt <= Now || enrollment.PaymentStatus == PaymentStatus.Confirmed)
        {
            logger.LogWarning("Receipt link refused (unknown, expired or already paid)");
            return null;
        }

        return enrollment;
    }

    private static PublicReceiptDto ToPublicDto(Enrollment e) => new()
    {
        PersonName = e.Person is null ? string.Empty : LocalizedText.Pick(e.Person.FullName, e.Person.FullNameAr),
        ProgramTitle = e.Cohort?.Program is null ? string.Empty : LocalizedText.Pick(e.Cohort.Program.Title, e.Cohort.Program.TitleAr),
        CohortCode = e.Cohort?.Code ?? string.Empty,
        AmountDue = e.AmountDue,
        PaymentStatus = e.PaymentStatus.ToString(),
        PaymentRejectionReason = e.PaymentRejectionReason,
        CanUpload = ReceiptBlocker(e) is null,
        ExpiresAt = e.ReceiptLinkExpiresAt ?? default,
    };

    // A new private upload link (replacing any earlier one). Only the hash is kept: the token itself exists in the
    // link and nowhere else.
    private (string Url, DateTime ExpiresAt) IssueReceiptLink(Enrollment enrollment)
    {
        var token = Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32));
        enrollment.ReceiptLinkTokenHash = HashToken(token);
        enrollment.ReceiptLinkExpiresAt = Now.Add(ReceiptLinkLifetime);
        return (urls.Value.SiteLink($"receipt/{token}"), enrollment.ReceiptLinkExpiresAt.Value);
    }

    private static string HashToken(string token) => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private void Decide(Enrollment enrollment, PaymentStatus status, Guid callerId, string? reason)
    {
        // A confirmed payment ends the trainee's upload link (scope).
        if (status == PaymentStatus.Confirmed)
            enrollment.ReceiptLinkTokenHash = null;

        enrollment.PaymentStatus = status;
        enrollment.PaymentDecidedById = callerId;
        enrollment.PaymentDecidedAt = Now;
        enrollment.PaymentRejectionReason = reason;
    }

    // Decided before anything changes, so the preview and the real run classify each item the same way.
    private static BulkConfirmResultDto Summarize(List<Guid> requested, Dictionary<Guid, Enrollment> found, bool preview)
    {
        var items = requested.Distinct().Select(id =>
        {
            if (!found.TryGetValue(id, out var e))
                return new BulkConfirmItemDto { EnrollmentId = id, Outcome = "Skipped", ReasonCode = "Enrollments.NotFound" };

            var eligible = e.PaymentStatus == PaymentStatus.ReceiptSubmitted;
            return new BulkConfirmItemDto
            {
                EnrollmentId = id,
                Outcome = eligible ? (preview ? "WillConfirm" : "Confirmed") : "Skipped",
                ReasonCode = eligible ? null : "Enrollments.NoReceiptToDecide",
                PaidAmount = e.PaidAmount,
                AmountDue = e.AmountDue,
                AmountDiffers = e.AmountDiffers(),
            };
        }).ToList();

        var confirmed = items.Where(i => i.ReasonCode is null).ToList();
        return new BulkConfirmResultDto
        {
            ConfirmedCount = confirmed.Count,
            SkippedCount = items.Count - confirmed.Count,
            TotalAmount = confirmed.Sum(i => i.PaidAmount ?? 0),
            AmountDiffersCount = confirmed.Count(i => i.AmountDiffers),
            Items = items,
        };
    }

    // One query for the whole batch (Architecture rule 11), untracked and without navigations, so attaching a
    // row later touches only that enrollment.
    private async Task<Dictionary<Guid, Enrollment>> LoadManyAsync(List<Guid> ids) =>
        (await unitOfWork.Repository<Enrollment, Guid>().ListAllWithSpecAsync(EnrollmentWithSpecs.ByIds(ids.Distinct().ToList())))
            .ToDictionary(e => e.Id);

    private async Task<ServiceResult<EnrollmentDetailsDto>> SaveAsync(Enrollment enrollment, string message)
    {
        enrollment.UpdatedAt = Now;
        enrollment.RowVersion = Guid.NewGuid().ToByteArray();
        try
        {
            await unitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            // P2: someone else changed this enrollment since it was read; their change stands.
            logger.LogWarning("Enrollment {EnrollmentId} changed concurrently", enrollment.Id);
            return Fail(localizer["Common.ChangedConcurrently"], "Common.ChangedConcurrently", 409);
        }

        await inApp.PublishAsync();
        return ServiceResult<EnrollmentDetailsDto>.Ok(enrollment.ToDetailsDto(), message);
    }

    private Task<Enrollment?> LoadAsync(Guid id) =>
        unitOfWork.Repository<Enrollment, Guid>().GetByIdWithSpecAsync(new EnrollmentWithSpecs(id));

    private static ServiceResult<EnrollmentDetailsDto> Fail(string message, string code, int status = 400) =>
        ServiceResult<EnrollmentDetailsDto>.Fail(message, code, status);

    private ServiceResult<EnrollmentDetailsDto> NotFound(Guid id)
    {
        logger.LogWarning("Enrollment {EnrollmentId} not found", id);
        return Fail(localizer["Enrollments.NotFound"], "Enrollments.NotFound", 404);
    }
}
