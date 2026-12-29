using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Authorization;

// The pages of the facility portal and who opens each one. The defaults below hold until a facility's general manager
// changes them for a role (Facility.PortalRoleSections) or for one person (User.PortalSections).
public static class PortalSections
{
    public const string Home = "home";
    public const string Readiness = "readiness";
    public const string Findings = "findings";
    public const string Badges = "badges";
    public const string Assistant = "assistant";
    public const string Guides = "guides";
    public const string Training = "training";
    public const string Requests = "requests";
    public const string Payments = "payments";
    public const string Users = "users";
    public const string Facility = "facility";
    public const string Activity = "activity";

    public static readonly IReadOnlyList<string> All =
        [Home, Readiness, Findings, Badges, Assistant, Guides, Training, Requests, Payments, Users, Facility, Activity];

    // Users stays with the general manager: whoever adds accounts could give themselves any other section.
    public static readonly IReadOnlyList<string> Grantable = [.. All.Except([Users])];

    public static readonly IReadOnlyDictionary<FacilityRole, IReadOnlyList<string>> Defaults = new Dictionary<FacilityRole, IReadOnlyList<string>>
    {
        [FacilityRole.QualityManager] = [.. Grantable.Except([Payments])],
        [FacilityRole.DepartmentHead] = [Home, Findings, Assistant, Guides, Training],
        [FacilityRole.Employee] = [Assistant, Guides, Training],
    };

    public static IReadOnlyList<string> OfRole(Facility facility, FacilityRole role) =>
        role == FacilityRole.GeneralManager ? All : facility.PortalRoleSections.GetValueOrDefault(role.ToString()) ?? Defaults[role];

    // The account's facility must be loaded.
    public static IReadOnlyList<string> Of(User user) =>
        user.FacilityRole == FacilityRole.GeneralManager ? All : user.PortalSections ?? OfRole(user.Facility!, user.FacilityRole!.Value);
}
