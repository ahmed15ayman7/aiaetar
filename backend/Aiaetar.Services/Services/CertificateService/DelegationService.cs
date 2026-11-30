using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.CertificateService.Dtos;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.PermissionService;

namespace Aiaetar.Services.Services.CertificateService;

public class DelegationService(
    IUnitOfWork unitOfWork,
    IPermissionService permissionService,
    INotificationService notifications,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<DelegationService> logger) : IDelegationService
{
    public const int MaxDays = 30;

    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<IReadOnlyList<DelegationDto>>> GetActiveAsync()
    {
        var now = Now;
        var delegations = await unitOfWork.Repository<ApprovalDelegation, Guid>().ListAllWithSpecAsync(new ApprovalDelegationWithSpecs(now));
        return ServiceResult<IReadOnlyList<DelegationDto>>.Ok(delegations.Select(d => ToDto(d, now)).ToList());
    }

    public async Task<ServiceResult<DelegationDto>> CreateAsync(Guid callerId, CreateDelegationDto dto)
    {
        logger.LogInformation("User {CallerId} delegating approval to {DelegateId} from {StartsAt} to {EndsAt}", callerId, dto.DelegateUserId, dto.StartsAt, dto.EndsAt);
        if (dto.DelegateUserId == callerId)
            return ServiceResult<DelegationDto>.Fail(localizer["Delegations.Self"], "Delegations.Self");

        var target = await unitOfWork.Repository<User, Guid>().GetByIdAsync(dto.DelegateUserId);
        if (target is null || !target.IsActive)
            return ServiceResult<DelegationDto>.NotFound(localizer["Users.NotFound"], "Users.NotFound");

        // Approval needs a 2FA session, so a delegate without 2FA couldn't use it (scope: the delegate has 2FA on).
        if (!target.TwoFactorEnabled)
            return ServiceResult<DelegationDto>.Fail(localizer["Delegations.DelegateNeedsTwoFactor"], "Delegations.DelegateNeedsTwoFactor");

        var now = Now;
        var delegation = new ApprovalDelegation
        {
            DelegatorId = callerId,
            DelegateId = target.Id,
            StartsAt = DateTime.SpecifyKind(dto.StartsAt, DateTimeKind.Utc),
            EndsAt = DateTime.SpecifyKind(dto.EndsAt, DateTimeKind.Utc),
            CreatedAt = now,
            UpdatedAt = now,
        };
        await unitOfWork.Repository<ApprovalDelegation, Guid>().AddAsync(delegation);
        await notifications.QueueSecurityNoticeAsync(SecurityEvent.DelegationStarted, target.FullName, callerId, target.Id);
        await unitOfWork.SaveChangesAsync();
        await permissionService.InvalidateAsync(target.Id);

        delegation.Delegate = target;
        delegation.Delegator = await unitOfWork.Repository<User, Guid>().GetByIdAsync(callerId);
        return ServiceResult<DelegationDto>.Created(ToDto(delegation, now), localizer["Delegations.Created"]);
    }

    public async Task<ServiceResult> RevokeAsync(Guid callerId, Guid id)
    {
        logger.LogInformation("User {CallerId} ending delegation {DelegationId}", callerId, id);
        var delegation = await unitOfWork.Repository<ApprovalDelegation, Guid>().GetByIdAsync(id);
        if (delegation is null || delegation.RevokedAt is not null)
            return ServiceResult.NotFound(localizer["Delegations.NotFound"], "Delegations.NotFound");

        delegation.RevokedAt = Now;
        delegation.UpdatedAt = Now;
        await unitOfWork.SaveChangesAsync();
        await permissionService.InvalidateAsync(delegation.DelegateId); // the lent permission stops on the next request
        return ServiceResult.Ok(localizer["Delegations.Revoked"]);
    }

    private static DelegationDto ToDto(ApprovalDelegation d, DateTime now) => new()
    {
        Id = d.Id,
        DelegateId = d.DelegateId,
        DelegateName = d.Delegate is null ? string.Empty : LocalizedText.Pick(d.Delegate.FullName, d.Delegate.FullNameAr),
        DelegatorName = d.Delegator is null ? string.Empty : LocalizedText.Pick(d.Delegator.FullName, d.Delegator.FullNameAr),
        StartsAt = d.StartsAt,
        EndsAt = d.EndsAt,
        IsActive = d.StartsAt <= now && d.EndsAt > now,
    };
}
