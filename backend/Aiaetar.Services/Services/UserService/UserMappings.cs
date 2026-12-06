using Aiaetar.Data.Entities;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.PermissionService;
using Aiaetar.Services.Services.UserService.Dtos;

namespace Aiaetar.Services.Services.UserService;

// Entity → DTO, once, at the service boundary (no AutoMapper: see docs/backend/scaffold-plan.md).
public static class UserMappings
{
    public static UserProfileDto ToProfileDto(this User user, DateTime now)
    {
        var role = user.UserRoles.Select(r => r.Role).FirstOrDefault();
        return new UserProfileDto
        {
            Id = user.Id,
            FullName = LocalizedText.Pick(user.FullName, user.FullNameAr),
            Email = user.Email ?? string.Empty,
            Role = role?.Name,
            RoleDisplayName = role is null ? null : LocalizedText.Pick(role.DisplayName, role.DisplayNameAr),
            IsActive = user.IsActive,
            HasPassword = !string.IsNullOrEmpty(user.PasswordHash),
            TwoFactorEnabled = user.TwoFactorEnabled,
            IsLockedOut = user.LockoutEnd > now,
            LastLoginAt = user.LastLoginAt,
        };
    }

    public static UserDetailsDto ToDetailsDto(this User user, DateTime now)
    {
        var role = user.UserRoles.Select(r => r.Role).FirstOrDefault();
        var effective = user.IsActive ? PermissionCalculator.Compute(user) : [];
        return new UserDetailsDto
        {
            Id = user.Id,
            Email = user.Email ?? string.Empty,
            FullName = user.FullName,
            FullNameAr = user.FullNameAr,
            PreferredLanguage = user.PreferredLanguage.ToString().ToLowerInvariant(),
            Role = role?.Name,
            RoleDisplayName = role is null ? null : LocalizedText.Pick(role.DisplayName, role.DisplayNameAr),
            IsActive = user.IsActive,
            TwoFactorEnabled = user.TwoFactorEnabled,
            TwoFactorRequired = PermissionCalculator.RequiresTwoFactor(PermissionCalculator.Compute(user)),
            IsLockedOut = user.LockoutEnd > now,
            LastLoginAt = user.LastLoginAt,
            CreatedAt = user.CreatedAt,
            Grants = user.Permissions.Where(p => p.IsGranted).Select(p => p.Permission).Order().ToList(),
            Denials = user.Permissions.Where(p => !p.IsGranted).Select(p => p.Permission).Order().ToList(),
            EffectivePermissions = effective.Order().ToList(),
        };
    }
}
