using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Authorization;

// Who may do what in the facility portal. Separate from Permissions on purpose: the CEO's role holds every permission in
// that catalogue, and no staff account may enter a facility's portal or the other way round.
public static class PortalPolicies
{
    public const string Any = "portal.any";
    public const string Heads = "portal.heads";
    public const string Managers = "portal.managers";
    public const string Owner = "portal.owner";

    // Not a portal policy: any signed-in member of the institute's staff.
    public const string Staff = "staff";

    public static readonly IReadOnlyDictionary<string, FacilityRole[]> Roles = new Dictionary<string, FacilityRole[]>
    {
        [Any] = Enum.GetValues<FacilityRole>(),
        [Heads] = [FacilityRole.GeneralManager, FacilityRole.QualityManager, FacilityRole.DepartmentHead],
        [Managers] = [FacilityRole.GeneralManager, FacilityRole.QualityManager],
        [Owner] = [FacilityRole.GeneralManager],
        [Staff] = [],
    };
}
