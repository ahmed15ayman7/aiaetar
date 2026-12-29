using System.Security.Cryptography;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.BadgeSpecifications;
using Aiaetar.Repository.Specifications.FacilitySpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Settings;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.BadgeService.Dtos;
using Aiaetar.Services.Services.StepUpService;
using Aiaetar.Services.Services.InAppNotificationService;

namespace Aiaetar.Services.Services.BadgeService;

public class BadgeService(
    IUnitOfWork unitOfWork,
    IStepUpService stepUp,
    IInAppNotificationService inApp,
    TimeProvider timeProvider,
    IOptions<UrlSettings> urls,
    IStringLocalizer<SharedResource> localizer,
    ILogger<BadgeService> logger) : IBadgeService
{
    // Crockford Base32: no I, L, O or U, so a typed code is unambiguous.
    private const string Crockford = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<PaginatedResultDto<BadgeProfileDto>>> GetAllAsync(BadgeQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var filter = new BadgeListFilter(
            query.FacilityId,
            ParseOrNull<BadgeType>(query.Type),
            ParseOrNull<BadgeStatus>(query.Status),
            query.Search?.Trim());
        var spec = new BadgeWithSpecs(filter, paging);
        var repo = unitOfWork.Repository<Badge, Guid>();

        var badges = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        return ServiceResult<PaginatedResultDto<BadgeProfileDto>>.Ok(new PaginatedResultDto<BadgeProfileDto>(
            badges.Select(b => b.ToProfileDto()).ToList(), paging.PageIndex, paging.PageSize, total));
    }

    public async Task<ServiceResult<BadgeDetailsDto>> GetDetailsAsync(Guid id)
    {
        var badge = await LoadAsync(id);
        return badge is null ? NotFound(id) : ServiceResult<BadgeDetailsDto>.Ok(badge.ToDetailsDto(urls.Value));
    }

    public async Task<ServiceResult<BadgeDetailsDto>> CreateAsync(Guid callerId, CreateBadgeDto dto)
    {
        logger.LogInformation("User {CallerId} drafting a {BadgeType} badge for facility {FacilityId}", callerId, dto.Type, dto.FacilityId);

        if (!Enum.TryParse<BadgeType>(dto.Type, ignoreCase: true, out var type))
            return Fail(localizer["Badges.TypeUnknown"], "Badges.TypeUnknown", 400);

        var facility = await unitOfWork.Repository<Facility, Guid>().GetByIdWithSpecAsync(new FacilityWithSpecs(dto.FacilityId));
        if (facility is null)
            return Fail(localizer["Facilities.NotFound"], "Facilities.NotFound", 404);
        if (!facility.IsActive)
            return Fail(localizer["Badges.FacilityInactive"], "Badges.FacilityInactive", 400);

        var now = Now;
        var badge = new Badge
        {
            FacilityId = facility.Id,
            Type = type,
            Scope = dto.Scope?.Trim(),
            ScopeAr = dto.ScopeAr?.Trim(),
            Status = BadgeStatus.Draft,
            CreatedById = callerId,
            CreatedAt = now,
            UpdatedAt = now,
            Conditions = BadgeConditionCatalog.All
                .Select((c, index) => new BadgeCondition { Position = index + 1, Title = c.Title, TitleAr = c.TitleAr })
                .ToList(),
        };

        await unitOfWork.Repository<Badge, Guid>().AddAsync(badge);
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Badge {BadgeId} drafted with {Count} conditions", badge.Id, badge.Conditions.Count);
        return ServiceResult<BadgeDetailsDto>.Created((await LoadAsync(badge.Id))!.ToDetailsDto(urls.Value), localizer["Badges.Drafted"]);
    }

    public async Task<ServiceResult<BadgeDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdateBadgeDto dto)
    {
        var badge = await LoadAsync(id);
        if (badge is null)
            return NotFound(id);
        if (badge.Status is not (BadgeStatus.Draft or BadgeStatus.PendingApproval))
            return Fail(localizer["Badges.NotEditable"], "Badges.NotEditable", 409);

        badge.Scope = dto.Scope?.Trim() ?? badge.Scope;
        badge.ScopeAr = dto.ScopeAr?.Trim() ?? badge.ScopeAr;
        badge.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<BadgeDetailsDto>.Ok(badge.ToDetailsDto(urls.Value), localizer["Badges.Updated"]);
    }

    // Each of the guide's eight conditions carries its own evidence; the badge cannot be submitted until all do.
    public async Task<ServiceResult<BadgeDetailsDto>> CompleteConditionAsync(Guid callerId, Guid id, int position, CompleteBadgeConditionDto dto)
    {
        var badge = await LoadAsync(id);
        if (badge is null)
            return NotFound(id);

        var condition = badge.Conditions.FirstOrDefault(c => c.Position == position);
        if (condition is null)
            return Fail(localizer["Badges.ConditionNotFound"], "Badges.ConditionNotFound", 404);

        // An issued badge changes only by accepting what its facility sent for the renewal.
        if (badge.Status is not (BadgeStatus.Draft or BadgeStatus.PendingApproval)
            && (badge.Status == BadgeStatus.Withdrawn || condition.SubmittedFileId != dto.FileId))
            return Fail(localizer["Badges.NotEditable"], "Badges.NotEditable", 409);

        if (await unitOfWork.Repository<StoredFile, Guid>().GetByIdAsync(dto.FileId) is null)
            return Fail(localizer["Badges.EvidenceNotFound"], "Badges.EvidenceNotFound", 400);

        var now = Now;
        condition.AttachmentFileId = dto.FileId;
        condition.CompletedAt = now;
        condition.CompletedById = callerId;
        condition.SubmittedFileId = null;
        condition.SubmittedAt = null;
        badge.UpdatedAt = now;
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Badge {BadgeId} condition {Position} completed by {CallerId}", id, position, callerId);
        return ServiceResult<BadgeDetailsDto>.Ok(badge.ToDetailsDto(urls.Value), localizer["Badges.ConditionCompleted"]);
    }

    public async Task<ServiceResult<BadgeDetailsDto>> SubmitAsync(Guid callerId, Guid id)
    {
        var badge = await LoadAsync(id);
        if (badge is null)
            return NotFound(id);
        if (badge.Status != BadgeStatus.Draft)
            return Fail(localizer["Badges.NotDraft"], "Badges.NotDraft", 409);

        var missing = badge.Conditions.Count(c => c.CompletedAt is null || c.AttachmentFileId is null);
        if (missing > 0)
        {
            logger.LogWarning("Badge {BadgeId} cannot be submitted: {Missing} conditions without evidence", id, missing);
            var incomplete = Fail(localizer["Badges.ConditionsIncomplete", missing], "Badges.ConditionsIncomplete", 409);
            incomplete.Data = badge.ToDetailsDto(urls.Value);
            return incomplete;
        }

        badge.Status = BadgeStatus.PendingApproval;
        badge.UpdatedAt = Now;
        await inApp.QueueAsync(InAppNotificationEvents.BadgeSubmitted(badge));
        await unitOfWork.SaveChangesAsync();
        await inApp.PublishAsync();
        return ServiceResult<BadgeDetailsDto>.Ok(badge.ToDetailsDto(urls.Value), localizer["Badges.Submitted"]);
    }

    public async Task<ServiceResult<BadgeDetailsDto>> ApproveAsync(Guid callerId, Guid id, ApproveBadgeDto dto)
    {
        logger.LogInformation("User {CallerId} approving badge {BadgeId}", callerId, id);
        var badge = await LoadAsync(id);
        if (badge is null)
            return NotFound(id);
        if (badge.Status != BadgeStatus.PendingApproval)
            return Fail(localizer["Badges.NotPending"], "Badges.NotPending", 409);

        // Separation of duties: the preparer never approves, even holding both permissions.
        if (badge.CreatedById == callerId)
            return Fail(localizer["Badges.SelfApproval"], "Badges.SelfApproval", 403);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<BadgeDetailsDto>();

        var now = Now;
        var year = now.Year;
        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            var serial = await unitOfWork.NextBadgeSerialAsync(badge.Type.Code(), year);
            badge.Number ??= $"BDG-{badge.Type.Code()}-{year}-{serial:00000}";
            badge.VerifyCode ??= NewVerifyCode();
            badge.Status = BadgeStatus.Issued;
            badge.CurrentVersion = Math.Max(badge.CurrentVersion, 1);
            badge.IssuedAt = now;
            badge.ExpiresAt = now.AddMonths(12);
            badge.UpdatedAt = now;
            badge.RowVersion = Guid.NewGuid().ToByteArray();
            await unitOfWork.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        logger.LogInformation("Badge {BadgeId} issued as {Number}", id, badge.Number);
        return ServiceResult<BadgeDetailsDto>.Ok(badge.ToDetailsDto(urls.Value), localizer["Badges.Approved", badge.Number!]);
    }

    // A renewal is a new version with the same number and the same QR, after the annual review.
    public async Task<ServiceResult<BadgeDetailsDto>> RenewAsync(Guid callerId, Guid id, ApproveBadgeDto dto)
    {
        var badge = await LoadAsync(id);
        if (badge is null)
            return NotFound(id);
        if (badge.Status is not (BadgeStatus.Issued or BadgeStatus.Suspended))
            return Fail(localizer["Badges.NotIssued"], "Badges.NotIssued", 409);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<BadgeDetailsDto>();

        var now = Now;
        // Renewing early must not cost the facility the months it has left: the new year starts where the old one ends.
        var renewalBase = badge.ExpiresAt is { } expiry && expiry > now ? expiry : now;
        badge.Status = BadgeStatus.Issued;
        badge.CurrentVersion += 1;
        badge.IssuedAt = now;
        badge.ExpiresAt = renewalBase.AddMonths(12);
        badge.SuspendedAt = null;
        badge.SuspensionReason = null;
        badge.ReinstatedAt = null;
        badge.UpdatedAt = now;
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Badge {BadgeId} renewed to v{Version}", id, badge.CurrentVersion);
        return ServiceResult<BadgeDetailsDto>.Ok(badge.ToDetailsDto(urls.Value), localizer["Badges.Renewed", badge.CurrentVersion]);
    }

    public async Task<ServiceResult<BadgeDetailsDto>> SuspendAsync(Guid callerId, Guid id, SuspendBadgeDto dto)
    {
        var badge = await LoadAsync(id);
        if (badge is null)
            return NotFound(id);
        if (badge.Status != BadgeStatus.Issued)
            return Fail(localizer["Badges.NotIssued"], "Badges.NotIssued", 409);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<BadgeDetailsDto>();

        var now = Now;
        badge.Status = BadgeStatus.Suspended;
        badge.SuspensionReason = dto.Reason.Trim();
        badge.SuspendedAt = now;
        badge.UpdatedAt = now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<BadgeDetailsDto>.Ok(badge.ToDetailsDto(urls.Value), localizer["Badges.Suspended"]);
    }

    public async Task<ServiceResult<BadgeDetailsDto>> ReinstateAsync(Guid callerId, Guid id)
    {
        var badge = await LoadAsync(id);
        if (badge is null)
            return NotFound(id);
        if (badge.Status != BadgeStatus.Suspended)
            return Fail(localizer["Badges.NotSuspended"], "Badges.NotSuspended", 409);

        var now = Now;
        badge.Status = BadgeStatus.Issued;
        badge.ReinstatedAt = now;
        badge.UpdatedAt = now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<BadgeDetailsDto>.Ok(badge.ToDetailsDto(urls.Value), localizer["Badges.Reinstated"]);
    }

    // Final, and it starts the guide's 14-day window for the facility to take the badge down.
    public async Task<ServiceResult<BadgeDetailsDto>> WithdrawAsync(Guid callerId, Guid id, WithdrawBadgeDto dto)
    {
        var badge = await LoadAsync(id);
        if (badge is null)
            return NotFound(id);
        if (badge.Status is BadgeStatus.Withdrawn)
            return Fail(localizer["Badges.AlreadyWithdrawn"], "Badges.AlreadyWithdrawn", 409);

        var verified = await stepUp.VerifyAsync(callerId, dto.TwoFactorCode);
        if (!verified.Success)
            return verified.AsFailure<BadgeDetailsDto>();

        var now = Now;
        badge.Status = BadgeStatus.Withdrawn;
        badge.WithdrawalReason = dto.Reason.Trim();
        badge.WithdrawnAt = now;
        badge.RemovalDueAt = now.AddDays(14);
        badge.UpdatedAt = now;
        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Badge {BadgeId} withdrawn; removal due {DueAt}", id, badge.RemovalDueAt);
        return ServiceResult<BadgeDetailsDto>.Ok(badge.ToDetailsDto(urls.Value), localizer["Badges.Withdrawn"]);
    }

    public async Task<ServiceResult<BadgeDetailsDto>> ConfirmRemovalAsync(Guid callerId, Guid id)
    {
        var badge = await LoadAsync(id);
        if (badge is null)
            return NotFound(id);
        if (badge.Status != BadgeStatus.Withdrawn)
            return Fail(localizer["Badges.NotWithdrawn"], "Badges.NotWithdrawn", 409);

        badge.RemovalConfirmedAt = Now;
        badge.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<BadgeDetailsDto>.Ok(badge.ToDetailsDto(urls.Value), localizer["Badges.RemovalConfirmed"]);
    }

    public async Task<ServiceResult<PublicBadgeDto>> VerifyAsync(string code)
    {
        var normalized = new string(code.ToUpperInvariant().Where(c => char.IsLetterOrDigit(c)).ToArray())
            .Replace('O', '0').Replace('I', '1').Replace('L', '1');

        var badge = await unitOfWork.Repository<Badge, Guid>().GetByIdWithSpecAsync(BadgeWithSpecs.ByVerifyCode(normalized));
        if (badge is null || badge.Status is BadgeStatus.Draft or BadgeStatus.PendingApproval)
        {
            logger.LogInformation("Badge verification missed for {Code}", normalized);
            return ServiceResult<PublicBadgeDto>.NotFound(localizer["Badges.VerifyNotFound"], "Badges.VerifyNotFound");
        }

        var expired = badge.Status == BadgeStatus.Issued && badge.ExpiresAt is { } expires && expires < Now;
        var status = badge.Status switch
        {
            BadgeStatus.Suspended => "Suspended",
            BadgeStatus.Withdrawn => "Withdrawn",
            _ => expired ? "Expired" : "Valid",
        };

        // A suspended or withdrawn badge shows the facility and the number, never the internal reason.
        return ServiceResult<PublicBadgeDto>.Ok(new PublicBadgeDto
        {
            Status = status,
            FacilityName = badge.Facility?.Name,
            Field = badge.Type.TypeName(),
            Scope = badge.Scope,
            Number = badge.Number,
            IssuedAt = badge.IssuedAt,
            ExpiresAt = badge.ExpiresAt,
            Disclaimer = BadgeWording.DisclaimerEn,
        });
    }

    private Task<Badge?> LoadAsync(Guid id) =>
        unitOfWork.Repository<Badge, Guid>().GetByIdWithSpecAsync(new BadgeWithSpecs(id));

    private static TEnum? ParseOrNull<TEnum>(string? value) where TEnum : struct, Enum =>
        Enum.TryParse<TEnum>(value, ignoreCase: true, out var parsed) ? parsed : null;

    private static string NewVerifyCode() =>
        new(Enumerable.Range(0, 10).Select(_ => Crockford[RandomNumberGenerator.GetInt32(Crockford.Length)]).ToArray());

    private ServiceResult<BadgeDetailsDto> NotFound(Guid id)
    {
        logger.LogWarning("Badge {BadgeId} not found", id);
        return ServiceResult<BadgeDetailsDto>.NotFound(localizer["Badges.NotFound"], "Badges.NotFound");
    }

    private ServiceResult<BadgeDetailsDto> Fail(string message, string errorCode, int statusCode) =>
        ServiceResult<BadgeDetailsDto>.Fail(message, errorCode, statusCode);

    public async Task<ServiceResult> DeleteAsync(Guid id)
    {
        var badge = await unitOfWork.Repository<Badge, Guid>().GetByIdAsync(id);
        return await unitOfWork.DeleteAsync(badge, "Badges.NotFound", localizer, badge?.Status == BadgeStatus.Draft);
    }
}
