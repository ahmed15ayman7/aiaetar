using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.IdentitySpecifications;
using Aiaetar.Repository.Specifications.Paginated;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.PermissionService;
using Aiaetar.Services.Services.UserService.Dtos;

namespace Aiaetar.Services.Services.UserService;

public class UserService(
    UserManager<User> userManager,
    [FromKeyedServices(DataEnvironment.Live)] IUnitOfWork unitOfWork,
    IPermissionService permissionService,
    INotificationService notifications,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<UserService> logger) : IUserService
{
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<PaginatedResultDto<UserProfileDto>>> GetAllAsync(UserQueryDto query)
    {
        var paging = new PaginationSpecification { PageIndex = query.PageIndex, PageSize = query.PageSize };
        var spec = new UserWithSpecs(query.Search, query.Role, query.IsActive, paging);
        var repo = unitOfWork.Repository<User, Guid>();

        var users = await repo.ListAllWithSpecAsync(spec);
        var total = await repo.CountWithSpecAsync(spec);
        var now = Now;

        return ServiceResult<PaginatedResultDto<UserProfileDto>>.Ok(new PaginatedResultDto<UserProfileDto>(
            users.Select(u => u.ToProfileDto(now)).ToList(),
            paging.PageIndex,
            paging.PageSize,
            total));
    }

    public async Task<ServiceResult<UserDetailsDto>> GetDetailsAsync(Guid id)
    {
        var user = await LoadAsync(id);
        return user is null ? UserNotFound<UserDetailsDto>(id) : ServiceResult<UserDetailsDto>.Ok(user.ToDetailsDto(Now));
    }

    public async Task<ServiceResult<UserDetailsDto>> CreateAsync(Guid callerId, CreateUserDto dto)
    {
        logger.LogInformation("User {CallerId} creating an account with role {Role}", callerId, dto.Role);

        if (RoleTemplates.PermissionsOf(dto.Role).Any(Permissions.IsSensitive) && !await CanGrantSensitiveAsync(callerId))
            return SensitiveForbidden<UserDetailsDto>(callerId);

        if (await userManager.FindByEmailAsync(dto.Email) is not null)
        {
            logger.LogWarning("Account creation refused: email already registered");
            return ServiceResult<UserDetailsDto>.Conflict(localizer["Users.EmailExists"], "Users.EmailExists");
        }

        var user = new User
        {
            UserName = dto.Email,
            Email = dto.Email,
            EmailConfirmed = true,
            FullName = dto.FullName.Trim(),
            FullNameAr = dto.FullNameAr?.Trim(),
            PreferredLanguage = ParseLanguage(dto.PreferredLanguage),
        };

        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            var invite = string.IsNullOrEmpty(dto.Password);
            var created = invite ? await userManager.CreateAsync(user) : await userManager.CreateAsync(user, dto.Password!);
            if (!created.Succeeded)
            {
                await transaction.RollbackAsync();
                logger.LogWarning("Account creation rejected by Identity: {Errors}", string.Join(",", created.Errors.Select(e => e.Code)));
                return ServiceResult<UserDetailsDto>.ValidationError(
                    new() { ["password"] = created.Errors.Select(e => e.Code).ToArray() },
                    localizer["Auth.PasswordRejected"], "Auth.PasswordRejected");
            }

            // The invitation is written before AddToRoleAsync, whose save commits it with the account.
            if (invite)
                await notifications.QueueInvitationAsync(user, await userManager.GeneratePasswordResetTokenAsync(user));

            var added = await userManager.AddToRoleAsync(user, dto.Role);
            if (!added.Succeeded)
                throw new InvalidOperationException($"Adding role {dto.Role} failed: {string.Join(",", added.Errors.Select(e => e.Code))}");

            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        var reloaded = await LoadAsync(user.Id);
        return ServiceResult<UserDetailsDto>.Created(reloaded!.ToDetailsDto(Now),
            localizer[string.IsNullOrEmpty(dto.Password) ? "Users.CreatedInvited" : "Users.Created"]);
    }

    public async Task<ServiceResult<UserDetailsDto>> UpdateAsync(Guid callerId, Guid id, UpdateUserDto dto)
    {
        logger.LogInformation("User {CallerId} updating account {UserId}", callerId, id);
        var user = await LoadAsync(id);
        if (user is null)
            return UserNotFound<UserDetailsDto>(id);

        var currentRole = CurrentRole(user);
        var roleChanges = currentRole != dto.Role;
        var activeChanges = user.IsActive != dto.IsActive;

        if (callerId == id && (roleChanges || activeChanges))
            return ServiceResult<UserDetailsDto>.Forbidden(localizer["Users.CannotEditOwnAccess"], "Users.CannotEditOwnAccess");

        // Assigning or removing a role that carries sensitive permissions, or switching off an account that holds
        // any, changes who holds them: only a holder of users.grant-sensitive may do that.
        var holdsSensitive = PermissionCalculator.Compute(user).Any(Permissions.IsSensitive);
        var touchesSensitive = (roleChanges
                && (RoleTemplates.PermissionsOf(dto.Role).Any(Permissions.IsSensitive) || holdsSensitive))
            || (activeChanges && holdsSensitive);
        if (touchesSensitive && !await CanGrantSensitiveAsync(callerId))
            return SensitiveForbidden<UserDetailsDto>(callerId);

        if ((roleChanges || activeChanges) && !await AnotherManagerRemainsAsync(user, dto.Role, dto.IsActive, user.Permissions))
            return LastManager<UserDetailsDto>(id);

        user.FullName = dto.FullName.Trim();
        user.FullNameAr = dto.FullNameAr?.Trim();
        user.PreferredLanguage = ParseLanguage(dto.PreferredLanguage);
        user.IsActive = dto.IsActive;
        user.UpdatedAt = Now;

        // Written before userManager.UpdateAsync, whose save commits it inside this transaction.
        if (roleChanges)
            await notifications.QueueSecurityNoticeAsync(SecurityEvent.PermissionsChanged, user.FullName, callerId, id);

        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            if (roleChanges)
            {
                if (currentRole is not null)
                    EnsureSucceeded(await userManager.RemoveFromRoleAsync(user, currentRole), "remove role");
                EnsureSucceeded(await userManager.AddToRoleAsync(user, dto.Role), "add role");
            }

            EnsureSucceeded(await userManager.UpdateAsync(user), "update user");
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        if (!dto.IsActive)
            await unitOfWork.RevokeUserSessionsAsync(id, Now);
        await permissionService.InvalidateAsync(id);

        var reloaded = await LoadAsync(id);
        return ServiceResult<UserDetailsDto>.Ok(reloaded!.ToDetailsDto(Now), localizer["Users.Updated"]);
    }

    public async Task<ServiceResult<UserDetailsDto>> UpdatePermissionsAsync(Guid callerId, Guid id, UpdateUserPermissionsDto dto)
    {
        logger.LogInformation("User {CallerId} updating permission exceptions of {UserId}", callerId, id);
        if (callerId == id)
            return ServiceResult<UserDetailsDto>.Forbidden(localizer["Users.CannotEditOwnAccess"], "Users.CannotEditOwnAccess");

        var user = await LoadAsync(id);
        if (user is null)
            return UserNotFound<UserDetailsDto>(id);

        var requested = dto.Grants.Distinct().Select(p => new UserPermission { UserId = id, Permission = p, IsGranted = true, ChangedById = callerId })
            .Concat(dto.Denials.Distinct().Select(p => new UserPermission { UserId = id, Permission = p, IsGranted = false, ChangedById = callerId }))
            .ToList();

        var before = user.Permissions.Select(p => (p.Permission, p.IsGranted)).ToHashSet();
        var after = requested.Select(p => (p.Permission, p.IsGranted)).ToHashSet();
        var changedCodes = before.Except(after).Concat(after.Except(before)).Select(p => p.Permission);
        // Changing the access of someone who holds sensitive permissions is the CEO's call, as for role changes and 2FA resets.
        var holdsSensitive = PermissionCalculator.Compute(user).Any(Permissions.IsSensitive);
        if ((changedCodes.Any(Permissions.IsSensitive) || (holdsSensitive && changedCodes.Any()))
            && !await CanGrantSensitiveAsync(callerId))
            return SensitiveForbidden<UserDetailsDto>(callerId);

        if (!await AnotherManagerRemainsAsync(user, CurrentRole(user), user.IsActive, requested))
            return LastManager<UserDetailsDto>(id);

        // One SaveChanges, so the swap is atomic without an explicit transaction.
        var repo = unitOfWork.Repository<UserPermission, Guid>();
        foreach (var existing in user.Permissions.ToList())
            repo.Delete(existing);
        await repo.AddRangeAsync(requested);
        if (!before.SetEquals(after))
            await notifications.QueueSecurityNoticeAsync(SecurityEvent.PermissionsChanged, user.FullName, callerId, id);
        await unitOfWork.SaveChangesAsync();
        await permissionService.InvalidateAsync(id);

        var reloaded = await LoadAsync(id);
        return ServiceResult<UserDetailsDto>.Ok(reloaded!.ToDetailsDto(Now), localizer["Users.PermissionsUpdated"]);
    }

    public async Task<ServiceResult> ResendInvitationAsync(Guid callerId, Guid id)
    {
        logger.LogInformation("User {CallerId} re-sending the invitation of {UserId}", callerId, id);
        var user = await LoadAsync(id);
        if (user is null)
        {
            logger.LogWarning("User {UserId} not found", id);
            return ServiceResult.NotFound(localizer["Users.NotFound"], "Users.NotFound");
        }

        // Someone who already chose a password uses "forgot password" instead.
        if (await userManager.HasPasswordAsync(user))
            return ServiceResult.Conflict(localizer["Users.AlreadyActivated"], "Users.AlreadyActivated");

        await notifications.QueueInvitationAsync(user, await userManager.GeneratePasswordResetTokenAsync(user));
        await unitOfWork.SaveChangesAsync();
        return ServiceResult.Ok(localizer["Users.InvitationSent"]);
    }

    public async Task<ServiceResult> ResetTwoFactorAsync(Guid callerId, Guid id)
    {
        logger.LogInformation("User {CallerId} resetting two-factor authentication of {UserId}", callerId, id);
        if (callerId == id)
            return ServiceResult.Forbidden(localizer["Users.CannotEditOwnAccess"], "Users.CannotEditOwnAccess");

        var user = await LoadAsync(id);
        if (user is null)
            return ServiceResult.NotFound(localizer["Users.NotFound"], "Users.NotFound");

        // Resetting someone's second factor is a route to their account, so for holders of sensitive
        // permissions only the person who can grant those may do it.
        if (PermissionCalculator.Compute(user).Any(Permissions.IsSensitive) && !await CanGrantSensitiveAsync(callerId))
        {
            logger.LogWarning("User {CallerId} may not reset 2FA of {UserId}, who holds sensitive permissions", callerId, id);
            return ServiceResult.Forbidden(localizer["Users.SensitiveGrantForbidden"], "Users.SensitiveGrantForbidden");
        }

        EnsureSucceeded(await userManager.SetTwoFactorEnabledAsync(user, false), "disable 2FA");
        EnsureSucceeded(await userManager.ResetAuthenticatorKeyAsync(user), "reset authenticator key");
        await unitOfWork.RevokeUserSessionsAsync(id, Now);
        return ServiceResult.Ok(localizer["Users.TwoFactorReset"]);
    }

    public ServiceResult<PermissionCatalogDto> GetCatalog() =>
        ServiceResult<PermissionCatalogDto>.Ok(new PermissionCatalogDto
        {
            Permissions = Permissions.All.Select(p => new PermissionItemDto
            {
                Code = p.Code,
                Name = LocalizedText.Pick(p.Name, p.NameAr),
                Sensitive = p.Sensitive,
                RequiresTwoFactor = p.RequiresTwoFactor,
            }).ToList(),
            Roles = RoleTemplates.All.Select(r => new RoleTemplateDto
            {
                Name = r.Name,
                DisplayName = LocalizedText.Pick(r.DisplayName, r.DisplayNameAr),
                Permissions = r.Permissions.Order().ToList(),
            }).ToList(),
        });

    // Staff only: a facility's accounts are managed from the facility (FacilityAccountService).
    private Task<User?> LoadAsync(Guid id) => unitOfWork.Repository<User, Guid>().GetByIdWithSpecAsync(UserWithSpecs.Staff(id));

    private static string? CurrentRole(User user) => user.UserRoles.Select(r => r.Role?.Name).FirstOrDefault();

    private async Task<bool> CanGrantSensitiveAsync(Guid callerId) =>
        (await permissionService.GetEffectivePermissionsAsync(callerId)).Contains(Permissions.UsersGrantSensitive);

    // After the change, at least one active account must still be able to manage users.
    private async Task<bool> AnotherManagerRemainsAsync(User target, string? newRole, bool newIsActive, IEnumerable<UserPermission> newExceptions)
    {
        var targetAfter = newIsActive
            && PermissionCalculator.Compute(newRole is null ? [] : [newRole], newExceptions).Contains(Permissions.UsersManage);
        if (targetAfter)
            return true;

        var others = await unitOfWork.Repository<User, Guid>().ListAllWithSpecAsync(UserWithSpecs.ActiveWithAccess());
        return others.Any(u => u.Id != target.Id && PermissionCalculator.Compute(u).Contains(Permissions.UsersManage));
    }

    private static PreferredLanguage ParseLanguage(string value) =>
        string.Equals(value, "en", StringComparison.OrdinalIgnoreCase) ? PreferredLanguage.En : PreferredLanguage.Ar;

    private static void EnsureSucceeded(IdentityResult result, string step)
    {
        if (!result.Succeeded)
            throw new InvalidOperationException($"Identity step '{step}' failed: {string.Join(",", result.Errors.Select(e => e.Code))}");
    }

    private ServiceResult<T> UserNotFound<T>(Guid id)
    {
        logger.LogWarning("User {UserId} not found", id);
        return ServiceResult<T>.NotFound(localizer["Users.NotFound"], "Users.NotFound");
    }

    private ServiceResult<T> SensitiveForbidden<T>(Guid callerId)
    {
        logger.LogWarning("User {CallerId} tried to change sensitive permissions without users.grant-sensitive", callerId);
        return ServiceResult<T>.Forbidden(localizer["Users.SensitiveGrantForbidden"], "Users.SensitiveGrantForbidden");
    }

    private ServiceResult<T> LastManager<T>(Guid id)
    {
        logger.LogWarning("Change refused: {UserId} is the last account that can manage users", id);
        return ServiceResult<T>.Conflict(localizer["Users.LastManager"], "Users.LastManager");
    }
}
