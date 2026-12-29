using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Authorization;

// What a portal endpoint asks of the account: one of these roles, and one of these sections open to it (none: any).
public sealed record PortalRule(FacilityRole[] Roles, params string[] Sections);

// Who may do what in the facility portal. Separate from Permissions on purpose: the CEO's role holds every permission in
// that catalogue, and no staff account may enter a facility's portal or the other way round.
public static class PortalPolicies
{
    public const string Any = "portal.any";
    public const string Managers = "portal.managers";
    public const string Manual = "portal.manual";

    // Followed by a section's name: the account has that section open.
    public const string Section = "portal.section.";

    // Not a portal policy: any signed-in member of the institute's staff.
    public const string Staff = "staff";

    private static readonly FacilityRole[] Everyone = Enum.GetValues<FacilityRole>();

    public static readonly IReadOnlyDictionary<string, PortalRule> Rules = new Dictionary<string, PortalRule>(
        PortalSections.All.Select(s => KeyValuePair.Create(Section + s, new PortalRule(Everyone, s))))
    {
        [Any] = new(Everyone),
        [Managers] = new([FacilityRole.GeneralManager, FacilityRole.QualityManager]),
        // The assistant's answers point to the manual's pages.
        [Manual] = new(Everyone, PortalSections.Guides, PortalSections.Assistant),
        [Staff] = new([]),
    };
}
