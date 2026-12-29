using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.AssessmentSpecifications;
using Aiaetar.Repository.Specifications.IdentitySpecifications;
using Aiaetar.Repository.Specifications.PortalSpecifications;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.NotificationService;
using Aiaetar.Services.Services.PortalService.Dtos;

namespace Aiaetar.Services.Services.PortalService;

// A facility's people and departments. The institute uses it from the facility's page (by is null); the facility's
// general manager uses it from the portal, where the facility comes from their own account.
public interface IFacilityAccountService
{
    Task<ServiceResult<IReadOnlyList<FacilityAccountDto>>> ListAsync(Guid facilityId);
    Task<ServiceResult<FacilityAccountDto>> CreateAsync(Guid facilityId, CreateFacilityAccountDto dto, PortalMember? by = null);
    Task<ServiceResult<FacilityAccountDto>> UpdateAsync(Guid facilityId, Guid id, UpdateFacilityAccountDto dto, PortalMember? by = null);
    Task<ServiceResult> ResendInvitationAsync(Guid facilityId, Guid id);

    Task<ServiceResult<PortalAccessDto>> GetAccessAsync(Guid facilityId);
    Task<ServiceResult<PortalAccessDto>> SaveAccessAsync(PortalMember by, PortalAccessDto dto);
    Task<ServiceResult<FacilityAccountDto>> SaveUserAccessAsync(PortalMember by, Guid id, SaveUserAccessDto dto);

    Task<ServiceResult<IReadOnlyList<FacilityDepartmentDto>>> ListDepartmentsAsync(Guid facilityId);
    Task<ServiceResult<FacilityDepartmentDto>> AddDepartmentAsync(Guid facilityId, SaveFacilityDepartmentDto dto, PortalMember? by = null);
    Task<ServiceResult> DeleteDepartmentAsync(Guid facilityId, Guid id, PortalMember? by = null);
}

public class FacilityAccountService(
    UserManager<User> userManager,
    [FromKeyedServices(DataEnvironment.Live)] IUnitOfWork unitOfWork,
    INotificationService notifications,
    TimeProvider timeProvider,
    IStringLocalizer<SharedResource> localizer,
    ILogger<FacilityAccountService> logger) : IFacilityAccountService
{
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;

    public async Task<ServiceResult<IReadOnlyList<FacilityAccountDto>>> ListAsync(Guid facilityId) =>
        ServiceResult<IReadOnlyList<FacilityAccountDto>>.Ok(
            (await unitOfWork.Repository<User, Guid>().ListAllWithSpecAsync(UserWithSpecs.OfFacility(facilityId))).Select(ToDto).ToList());

    public async Task<ServiceResult<FacilityAccountDto>> CreateAsync(Guid facilityId, CreateFacilityAccountDto dto, PortalMember? by = null)
    {
        logger.LogInformation("Adding a {Role} account to facility {FacilityId}", dto.Role, facilityId);
        var role = Enum.Parse<FacilityRole>(dto.Role, ignoreCase: true);
        if (by is not null && role == FacilityRole.GeneralManager)
            return Fail("FacilityAccounts.OwnerByInstitute", 403);
        if (await unitOfWork.Repository<Facility, Guid>().GetByIdAsync(facilityId) is not { IsActive: true })
            return Fail("Facilities.NotFound", 404);
        if (dto.DepartmentId is { } departmentId && await DepartmentAsync(facilityId, departmentId) is null)
            return Fail("FacilityDepartments.NotFound", 400);
        if (await userManager.FindByEmailAsync(dto.Email.Trim()) is not null)
            return Fail("Users.EmailExists", 409);

        var now = Now;
        var user = new User
        {
            UserName = dto.Email.Trim(),
            Email = dto.Email.Trim(),
            EmailConfirmed = true,
            FullName = dto.Name.Trim(),
            FullNameAr = string.IsNullOrWhiteSpace(dto.NameAr) ? null : dto.NameAr.Trim(),
            PreferredLanguage = Enum.Parse<PreferredLanguage>(dto.PreferredLanguage, ignoreCase: true),
            FacilityId = facilityId,
            FacilityRole = role,
            DepartmentId = dto.DepartmentId,
            JobTitle = string.IsNullOrWhiteSpace(dto.JobTitle) ? null : dto.JobTitle.Trim(),
        };

        await using var transaction = await unitOfWork.BeginTransactionAsync();
        try
        {
            var created = await userManager.CreateAsync(user);
            if (!created.Succeeded)
            {
                await transaction.RollbackAsync();
                logger.LogWarning("Facility account rejected by Identity: {Errors}", string.Join(",", created.Errors.Select(e => e.Code)));
                return Fail("Users.EmailExists", 409);
            }

            await notifications.QueueInvitationAsync(user, await userManager.GeneratePasswordResetTokenAsync(user));
            await RecordAsync(by, "user.added", user.FullName, now);
            await unitOfWork.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        return ServiceResult<FacilityAccountDto>.Created(ToDto((await LoadAsync(facilityId, user.Id))!), localizer["Users.CreatedInvited"]);
    }

    public async Task<ServiceResult<FacilityAccountDto>> UpdateAsync(Guid facilityId, Guid id, UpdateFacilityAccountDto dto, PortalMember? by = null)
    {
        logger.LogInformation("Updating account {UserId} of facility {FacilityId}: {Role}, active {IsActive}", id, facilityId, dto.Role, dto.IsActive);
        var user = await LoadAsync(facilityId, id);
        if (user is null)
            return Fail("Users.NotFound", 404);

        // Only the institute names or removes a general manager, so a facility can neither lose its owner nor add another.
        var role = Enum.Parse<FacilityRole>(dto.Role, ignoreCase: true);
        if (by is not null && (role == FacilityRole.GeneralManager || user.FacilityRole == FacilityRole.GeneralManager))
            return Fail("FacilityAccounts.OwnerByInstitute", 403);
        if (dto.DepartmentId is { } departmentId && await DepartmentAsync(facilityId, departmentId) is null)
            return Fail("FacilityDepartments.NotFound", 400);

        var now = Now;
        var type = user.IsActive == dto.IsActive ? "user.updated" : dto.IsActive ? "user.started" : "user.stopped";
        // Sections given to someone in one role are not carried into the next.
        if (user.FacilityRole != role)
            user.PortalSections = null;
        user.FacilityRole = role;
        user.DepartmentId = dto.DepartmentId;
        user.JobTitle = string.IsNullOrWhiteSpace(dto.JobTitle) ? null : dto.JobTitle.Trim();
        user.IsActive = dto.IsActive;
        user.UpdatedAt = now;
        await RecordAsync(by, type, user.FullName, now);
        await unitOfWork.SaveChangesAsync();
        if (!dto.IsActive)
            await unitOfWork.RevokeUserSessionsAsync(id, now);
        return ServiceResult<FacilityAccountDto>.Ok(ToDto((await LoadAsync(facilityId, id))!), localizer["Users.Updated"]);
    }

    public async Task<ServiceResult> ResendInvitationAsync(Guid facilityId, Guid id)
    {
        if (await LoadAsync(facilityId, id) is not { } user)
            return ServiceResult.NotFound(localizer["Users.NotFound"], "Users.NotFound");
        if (user.PasswordHash is not null)
            return ServiceResult.Conflict(localizer["Users.AlreadyActivated"], "Users.AlreadyActivated");

        await notifications.QueueInvitationAsync(user, await userManager.GeneratePasswordResetTokenAsync(user));
        await unitOfWork.SaveChangesAsync();
        return ServiceResult.Ok(localizer["Users.InvitationSent"]);
    }

    public async Task<ServiceResult<PortalAccessDto>> GetAccessAsync(Guid facilityId) =>
        ServiceResult<PortalAccessDto>.Ok(ToAccess((await unitOfWork.Repository<Facility, Guid>().GetByIdAsync(facilityId))!));

    public async Task<ServiceResult<PortalAccessDto>> SaveAccessAsync(PortalMember by, PortalAccessDto dto)
    {
        logger.LogInformation("User {UserId} changing what each role opens in the portal of facility {FacilityId}", by.UserId, by.FacilityId);
        var now = Now;
        var facility = (await unitOfWork.Repository<Facility, Guid>().GetByIdAsync(by.FacilityId))!;
        facility.PortalRoleSections = dto.Roles.ToDictionary(r => Enum.Parse<FacilityRole>(r.Key).ToString(), r => InOrder(r.Value));
        facility.UpdatedById = by.UserId;
        facility.UpdatedAt = now;
        await RecordAsync(by, "access.roles", null, now);
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<PortalAccessDto>.Ok(ToAccess(facility), localizer["Users.Updated"]);
    }

    public async Task<ServiceResult<FacilityAccountDto>> SaveUserAccessAsync(PortalMember by, Guid id, SaveUserAccessDto dto)
    {
        logger.LogInformation("User {UserId} changing what account {AccountId} opens in the portal", by.UserId, id);
        if (await LoadAsync(by.FacilityId, id) is not { } user)
            return Fail("Users.NotFound", 404);
        if (user.FacilityRole == FacilityRole.GeneralManager)
            return Fail("FacilityAccounts.OwnerByInstitute", 403);

        var now = Now;
        user.PortalSections = dto.Sections is null ? null : InOrder(dto.Sections);
        user.UpdatedAt = now;
        await RecordAsync(by, "access.user", user.FullName, now);
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<FacilityAccountDto>.Ok(ToDto(user), localizer["Users.Updated"]);
    }

    public async Task<ServiceResult<IReadOnlyList<FacilityDepartmentDto>>> ListDepartmentsAsync(Guid facilityId) =>
        ServiceResult<IReadOnlyList<FacilityDepartmentDto>>.Ok(
            (await unitOfWork.Repository<FacilityDepartment, Guid>().ListAllWithSpecAsync(new FacilityDepartmentWithSpecs(facilityId))).Select(ToDto).ToList());

    public async Task<ServiceResult<FacilityDepartmentDto>> AddDepartmentAsync(Guid facilityId, SaveFacilityDepartmentDto dto, PortalMember? by = null)
    {
        logger.LogInformation("Adding a department to facility {FacilityId}", facilityId);
        if (!await unitOfWork.Repository<Facility, Guid>().ExistsAsync(facilityId))
            return ServiceResult<FacilityDepartmentDto>.NotFound(localizer["Facilities.NotFound"], "Facilities.NotFound");
        var repo = unitOfWork.Repository<FacilityDepartment, Guid>();
        if (await repo.CountWithSpecAsync(FacilityDepartmentWithSpecs.Named(facilityId, dto.Name.Trim())) > 0)
            return ServiceResult<FacilityDepartmentDto>.Conflict(localizer["FacilityDepartments.Exists"], "FacilityDepartments.Exists");

        var now = Now;
        var department = new FacilityDepartment
        {
            FacilityId = facilityId,
            Name = dto.Name.Trim(),
            NameAr = string.IsNullOrWhiteSpace(dto.NameAr) ? null : dto.NameAr.Trim(),
            CreatedAt = now,
            UpdatedAt = now,
        };
        await repo.AddAsync(department);
        await RecordAsync(by, "department.added", department.Name, now);
        await unitOfWork.SaveChangesAsync();
        return ServiceResult<FacilityDepartmentDto>.Created(ToDto(department), localizer["FacilityDepartments.Added"]);
    }

    // A department someone works in, or with a finding on it, stays: deleting it would lose who was responsible.
    public async Task<ServiceResult> DeleteDepartmentAsync(Guid facilityId, Guid id, PortalMember? by = null)
    {
        if (await DepartmentAsync(facilityId, id) is not { } department)
            return ServiceResult.NotFound(localizer["FacilityDepartments.NotFound"], "FacilityDepartments.NotFound");
        if (await unitOfWork.Repository<QualityFinding, Guid>().CountWithSpecAsync(QualityFindingWithSpecs.OfDepartment(id)) > 0
            || (await unitOfWork.Repository<User, Guid>().ListAllWithSpecAsync(UserWithSpecs.OfFacility(facilityId))).Any(u => u.DepartmentId == id))
            return ServiceResult.Conflict(localizer["FacilityDepartments.InUse"], "FacilityDepartments.InUse");

        unitOfWork.Repository<FacilityDepartment, Guid>().Delete(department);
        await RecordAsync(by, "department.removed", department.Name, Now);
        await unitOfWork.SaveChangesAsync();
        return ServiceResult.Ok(localizer["FacilityDepartments.Deleted"]);
    }

    private async Task RecordAsync(PortalMember? by, string type, string? subject, DateTime now)
    {
        if (by is not null)
            await unitOfWork.Repository<FacilityActivity, Guid>().AddAsync(by.Did(type, subject, now));
    }

    private Task<User?> LoadAsync(Guid facilityId, Guid id) =>
        unitOfWork.Repository<User, Guid>().GetByIdWithSpecAsync(UserWithSpecs.OfFacility(facilityId, id));

    private Task<FacilityDepartment?> DepartmentAsync(Guid facilityId, Guid id) =>
        unitOfWork.Repository<FacilityDepartment, Guid>().GetByIdWithSpecAsync(new FacilityDepartmentWithSpecs(facilityId, id));

    private static FacilityDepartmentDto ToDto(FacilityDepartment department) =>
        new() { Id = department.Id, Name = LocalizedText.Pick(department.Name, department.NameAr) };

    private static List<string> InOrder(IEnumerable<string> sections) => PortalSections.Grantable.Intersect(sections).ToList();

    private static PortalAccessDto ToAccess(Facility facility) =>
        new() { Roles = PortalSections.Defaults.Keys.ToDictionary(r => r.ToString(), r => PortalSections.OfRole(facility, r).ToList()) };

    private static FacilityAccountDto ToDto(User user) => new()
    {
        Id = user.Id,
        Name = LocalizedText.Pick(user.FullName, user.FullNameAr),
        Email = user.Email ?? string.Empty,
        JobTitle = user.JobTitle,
        Role = user.FacilityRole!.Value.ToString(),
        DepartmentId = user.DepartmentId,
        Department = user.Department is { } department ? LocalizedText.Pick(department.Name, department.NameAr) : null,
        IsActive = user.IsActive,
        Invited = user.PasswordHash is null,
        LastLoginAt = user.LastLoginAt,
        Sections = PortalSections.Of(user),
        OwnSections = user.PortalSections is not null,
    };

    private ServiceResult<FacilityAccountDto> Fail(string key, int statusCode)
    {
        logger.LogWarning("Facility account change refused: {Code}", key);
        return ServiceResult<FacilityAccountDto>.Fail(localizer[key], key, statusCode);
    }
}
