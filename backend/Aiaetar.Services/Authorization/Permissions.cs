namespace Aiaetar.Services.Authorization;

// Every permission the API checks, as module.action. An endpoint is bound to exactly one of these.
public static class Permissions
{
    public const string PeopleView = "people.view";
    public const string PeopleViewSensitive = "people.view-sensitive";
    public const string PeopleManage = "people.manage";
    public const string ProgramsManage = "programs.manage";
    public const string FacilitiesView = "facilities.view";
    public const string FacilitiesManage = "facilities.manage";
    public const string BadgesView = "badges.view";
    public const string BadgesDraft = "badges.draft";
    public const string BadgesApprove = "badges.approve";
    public const string DocumentsView = "documents.view";
    public const string DocumentsDraft = "documents.draft";
    public const string DocumentsApprove = "documents.approve";
    public const string PaymentsConfirm = "payments.confirm";
    public const string CertificatesView = "certificates.view";
    public const string CertificatesDraft = "certificates.draft";
    public const string CertificatesApprove = "certificates.approve";
    public const string CertificatesRevoke = "certificates.revoke";
    public const string CertificatesDelegate = "certificates.delegate";
    public const string QualityView = "quality.view";
    public const string QualityManage = "quality.manage";
    public const string AssessmentsApprove = "assessments.approve";
    public const string ReportsView = "reports.view";
    public const string ReportsExport = "reports.export";
    public const string AuditView = "audit.view";
    public const string UsersManage = "users.manage";
    public const string UsersGrantSensitive = "users.grant-sensitive";
    public const string SettingsManage = "settings.manage";
    public const string MagazineEdit = "magazine.edit";
    public const string MagazinePublish = "magazine.publish";
    public const string ContentManage = "content.manage";
    public const string InboxView = "inbox.view";
    public const string IntegrationsView = "integrations.view";
    public const string IntegrationsManage = "integrations.manage";
    public const string RecycleBin = "records.recycle-bin";
    public const string AssistantManage = "assistant.manage";

    // Sensitive: only a holder of users.grant-sensitive (the CEO) may grant or remove it.
    // RequiresTwoFactor: the permission is only honoured on a session that passed 2FA.
    public static readonly IReadOnlyList<PermissionDefinition> All =
    [
        new(PeopleView, "View people, programs and cohorts", "عرض الأفراد والبرامج والدفعات", Sensitive: false, RequiresTwoFactor: false),
        new(PeopleViewSensitive, "Reveal national ID and phone", "كشف الرقم القومي والتليفون", Sensitive: true, RequiresTwoFactor: false),
        new(PeopleManage, "Add and edit people", "إضافة وتعديل الأفراد", Sensitive: false, RequiresTwoFactor: false),
        new(ProgramsManage, "Manage programs, cohorts and enrollments", "إدارة البرامج والدفعات وتسجيل المتدربين", Sensitive: false, RequiresTwoFactor: false),
        new(FacilitiesView, "View facilities", "عرض المنشآت", Sensitive: false, RequiresTwoFactor: false),
        new(FacilitiesManage, "Add and edit facilities", "إضافة وتعديل المنشآت", Sensitive: false, RequiresTwoFactor: false),
        new(BadgesView, "View qualification badges", "عرض بادجات التأهيل", Sensitive: false, RequiresTwoFactor: false),
        new(BadgesDraft, "Prepare badge drafts and their evidence", "تجهيز مسودات البادجات ومرفقاتها", Sensitive: false, RequiresTwoFactor: true),
        new(BadgesApprove, "Approve, renew, suspend and withdraw badges", "اعتماد وتجديد وتعليق وسحب البادجات", Sensitive: true, RequiresTwoFactor: true),
        new(DocumentsView, "View the other documents register", "عرض سجل الوثائق الأخرى", Sensitive: false, RequiresTwoFactor: false),
        new(DocumentsDraft, "Prepare document drafts and upload their sources", "تجهيز مسودات الوثائق ورفع مصادرها", Sensitive: false, RequiresTwoFactor: true),
        new(DocumentsApprove, "Approve and withdraw documents", "اعتماد الوثائق وسحبها", Sensitive: true, RequiresTwoFactor: true),
        new(PaymentsConfirm, "Confirm InstaPay transfers", "تأكيد تحويلات InstaPay", Sensitive: true, RequiresTwoFactor: true),
        new(CertificatesView, "View certificates", "عرض الشهادات", Sensitive: false, RequiresTwoFactor: false),
        new(CertificatesDraft, "Prepare drafts and bulk issue", "تجهيز المسودات والإصدار الجماعي", Sensitive: false, RequiresTwoFactor: true),
        new(CertificatesApprove, "Approve certificates", "اعتماد الشهادات", Sensitive: true, RequiresTwoFactor: true),
        new(CertificatesRevoke, "Revoke, suspend and replace certificates", "إلغاء وتعليق واستبدال الشهادات", Sensitive: false, RequiresTwoFactor: true),
        new(CertificatesDelegate, "Delegate approval", "تفويض الاعتماد", Sensitive: true, RequiresTwoFactor: true),
        new(QualityView, "View quality reviews", "عرض مراجعات الجودة", Sensitive: false, RequiresTwoFactor: false),
        new(QualityManage, "Manage quality reviews and findings", "إدارة مراجعات وملاحظات الجودة", Sensitive: false, RequiresTwoFactor: false),
        new(AssessmentsApprove, "Approve facility assessments", "اعتماد تقييمات المنشآت", Sensitive: true, RequiresTwoFactor: true),
        new(ReportsView, "View reports and the dashboard", "عرض التقارير واللوحة الرئيسية", Sensitive: false, RequiresTwoFactor: false),
        new(ReportsExport, "Export to Excel or PDF", "التصدير لـ Excel أو PDF", Sensitive: true, RequiresTwoFactor: false),
        new(AuditView, "View the audit log", "عرض سجل التدقيق", Sensitive: true, RequiresTwoFactor: false),
        new(UsersManage, "Add users and change their access", "إضافة المستخدمين وتعديل صلاحياتهم", Sensitive: false, RequiresTwoFactor: true),
        new(UsersGrantSensitive, "Grant sensitive permissions", "منح الصلاحيات الحساسة", Sensitive: true, RequiresTwoFactor: true),
        new(SettingsManage, "Manage system settings and templates", "إدارة إعدادات النظام والقوالب", Sensitive: false, RequiresTwoFactor: true),
        new(MagazineEdit, "Edit magazine issues and articles", "تحرير أعداد ومقالات المجلة", Sensitive: false, RequiresTwoFactor: false),
        new(MagazinePublish, "Schedule and publish magazine issues", "جدولة ونشر أعداد المجلة", Sensitive: false, RequiresTwoFactor: false),
        new(ContentManage, "Manage public site content", "إدارة محتوى الموقع العام", Sensitive: false, RequiresTwoFactor: false),
        new(IntegrationsView, "View integration parties and keys", "عرض جهات التكامل ومفاتيحها", Sensitive: false, RequiresTwoFactor: false),
        new(IntegrationsManage, "Create parties, keys and webhooks", "إنشاء الجهات والمفاتيح والـ webhooks", Sensitive: true, RequiresTwoFactor: true),
        new(InboxView, "Handle the inbox", "متابعة صندوق الوارد", Sensitive: false, RequiresTwoFactor: false),
        new(AssistantManage, "Write and publish the assistant's answers", "كتابة ونشر إجابات المساعد", Sensitive: false, RequiresTwoFactor: false),
        new(RecycleBin, "Restore or permanently delete records in the recycle bin", "استرجاع السجلات المحذوفة أو مسحها نهائيًا", Sensitive: true, RequiresTwoFactor: true),
    ];

    private static readonly Dictionary<string, PermissionDefinition> ByCode = All.ToDictionary(p => p.Code);

    public static bool Exists(string code) => ByCode.ContainsKey(code);

    public static bool IsSensitive(string code) => ByCode.TryGetValue(code, out var p) && p.Sensitive;

    public static bool RequiresTwoFactor(string code) => ByCode.TryGetValue(code, out var p) && p.RequiresTwoFactor;
}

public sealed record PermissionDefinition(string Code, string Name, string NameAr, bool Sensitive, bool RequiresTwoFactor);
