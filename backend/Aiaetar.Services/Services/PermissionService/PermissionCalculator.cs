using Aiaetar.Data.Entities;
using Aiaetar.Services.Authorization;

namespace Aiaetar.Services.Services.PermissionService;

public static class PermissionCalculator
{
    // Role template permissions, plus per-user grants, minus per-user denials.
    public static HashSet<string> Compute(IEnumerable<string> roleNames, IEnumerable<UserPermission> exceptions)
    {
        var result = roleNames.SelectMany(RoleTemplates.PermissionsOf).ToHashSet();
        foreach (var exception in exceptions)
        {
            if (exception.IsGranted)
                result.Add(exception.Permission);
            else
                result.Remove(exception.Permission);
        }

        result.RemoveWhere(code => !Permissions.Exists(code));
        return result;
    }

    public static HashSet<string> Compute(User user) =>
        Compute(user.UserRoles.Select(r => r.Role?.Name).OfType<string>(), user.Permissions);

    public static bool RequiresTwoFactor(IEnumerable<string> permissions) => permissions.Any(Permissions.RequiresTwoFactor);
}
