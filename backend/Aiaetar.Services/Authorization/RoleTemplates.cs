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
        // Approves and confirms payments but never prepares drafts, so preparing and approving stay separate.
        new(Ceo, "Chief Executive Officer", "المدير التنفيذي",
        [
            PeopleView, PeopleViewSensitive, PeopleManage, ProgramsManage, FacilitiesView, FacilitiesManage, BadgesView, BadgesApprove, DocumentsView, DocumentsApprove, PaymentsConfirm,
            CertificatesView, CertificatesApprove, CertificatesRevoke, CertificatesDelegate,
            QualityView, ReportsView, ReportsExport, AuditView,
            UsersManage, UsersGrantSensitive, SettingsManage,
            MagazineEdit, MagazinePublish, ContentManage, InboxView,
        ]),
        new(EducationManager, "Head of Education and Qualification", "مدير قطاع التعليم والتأهيل",
            [PeopleView, PeopleManage, ProgramsManage, FacilitiesView, FacilitiesManage, BadgesView, DocumentsView, CertificatesView, QualityView, ReportsView, InboxView]),
        new(CertificatesOfficer, "Certificates Officer", "مسؤول الشهادات",
            [PeopleView, PeopleViewSensitive, CertificatesView, CertificatesDraft, CertificatesRevoke, FacilitiesView, BadgesView, BadgesDraft, DocumentsView, DocumentsDraft, ReportsView]),
        new(QualityManager, "Quality Manager", "مدير الجودة",
            [PeopleView, PeopleViewSensitive, CertificatesView, QualityView, QualityManage, FacilitiesView, BadgesView, DocumentsView, ReportsView, AuditView]),
        new(ItAdmin, "System Administrator", "مدير النظام",
            [UsersManage, SettingsManage, ContentManage]),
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
