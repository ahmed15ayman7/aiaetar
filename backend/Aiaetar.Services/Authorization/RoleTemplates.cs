using static Aiaetar.Services.Authorization.Permissions;

namespace Aiaetar.Services.Authorization;

// The role templates from the scope's R1 role matrix. A user has exactly one; per-user exceptions sit on top.
// The trainer has no login in R1, so has no template here.
public static class RoleTemplates
{
    public const string Ceo = "ceo";
    public const string EducationManager = "education_manager";
    public const string CertificatesOfficer = "certificates_officer";
    public const string QualityManager = "quality_manager";
    public const string ItAdmin = "it_admin";
    public const string EditorChief = "editor_chief";
    public const string Editor = "editor";

    public static readonly IReadOnlyList<RoleTemplate> All =
    [
        // The executive director runs the institute and is closed out of nothing: the top role holds the whole catalog,
        // computed from it rather than listed, so a permission added later is in this role without anyone remembering.
        // Every other role keeps its separation, and the tests hold that line: only this role may both prepare and
        // approve the same record.
        new(Ceo, "Chief Executive Officer", "المدير التنفيذي", Permissions.All.Select(p => p.Code).ToHashSet()),
        new(EducationManager, "Head of Education and Qualification", "مدير قطاع التعليم والتأهيل",
            [PeopleView, PeopleManage, ProgramsManage, FacilitiesView, FacilitiesManage, BadgesView, DocumentsView, CertificatesView, QualityView, ReportsView, InboxView]),
        new(CertificatesOfficer, "Certificates Officer", "مسؤول الشهادات",
            [PeopleView, PeopleViewSensitive, CertificatesView, CertificatesDraft, CertificatesRevoke, FacilitiesView, BadgesView, BadgesDraft, DocumentsView, DocumentsDraft, ReportsView]),
        new(QualityManager, "Quality Manager", "مدير الجودة",
            [PeopleView, PeopleViewSensitive, CertificatesView, QualityView, QualityManage, FacilitiesView, BadgesView, DocumentsView, ReportsView, AuditView]),
        new(ItAdmin, "System Administrator", "مدير النظام",
            [UsersManage, SettingsManage, ContentManage, IntegrationsView, IntegrationsManage]),
        new(EditorChief, "Editor-in-Chief", "رئيس التحرير",
            [MagazineEdit, MagazinePublish, ContentManage, InboxView]),
        new(Editor, "Editor", "المحرر",
            [MagazineEdit, ContentManage]),
    ];

    private static readonly Dictionary<string, RoleTemplate> ByName = All.ToDictionary(r => r.Name);

    public static bool Exists(string name) => ByName.ContainsKey(name);

    public static IReadOnlySet<string> PermissionsOf(string name) =>
        ByName.TryGetValue(name, out var role) ? role.Permissions : new HashSet<string>();
}

public sealed record RoleTemplate(string Name, string DisplayName, string DisplayNameAr, IReadOnlySet<string> Permissions)
{
    public RoleTemplate(string name, string displayName, string displayNameAr, string[] permissions)
        : this(name, displayName, displayNameAr, permissions.ToHashSet())
    {
    }
}
