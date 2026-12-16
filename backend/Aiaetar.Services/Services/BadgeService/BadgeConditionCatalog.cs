namespace Aiaetar.Services.Services.BadgeService;

// The policy guide's eight conditions for using a badge (section 4), reviewed before first use and at every renewal.
// A draft cannot be submitted until each one carries its own evidence.
public static class BadgeConditionCatalog
{
    public static readonly IReadOnlyList<(string Title, string TitleAr)> All =
    [
        ("The qualification programme for the field is completed under the AIAETAR methodology and recorded in the review and approval register",
            "استكمال برنامج التأهيل للمجال وفق منهجية المعهد، وتسجيله في سجل المراجعة والاعتماد"),
        ("The organisation's Integrated SOPs Manual is approved by its top management",
            "اعتماد دليل إجراءات العمل المتكامل للمنشأة من إدارتها العليا"),
        ("Field validation of the procedures and records for the field is completed (Appendix F of the manual)",
            "استكمال التحقق الميداني من الإجراءات والسجلات الخاصة بالمجال (الملحق F من الدليل)"),
        ("Written approval for use is given by AIAETAR and by the General Manager of the organisation",
            "موافقة كتابية على الاستخدام من المعهد ومن المدير العام للمنشأة"),
        ("Only the badge for the field whose qualification is complete is used",
            "استخدام بادج المجال الذي اكتمل التأهيل فيه فقط"),
        ("The scope is limited to the organisation named in the review and approval register and does not extend to other facilities or branches",
            "قصر النطاق على المنشأة المذكورة في سجل المراجعة والاعتماد، دون امتداد لفروع أو مواقع أخرى"),
        ("The official ISO logo and certification bodies' marks are never combined with these badges",
            "عدم دمج شعار ISO الرسمي أو علامات جهات المانحة مع هذه البادجات"),
        ("The sizes, colours and rules in the policy guide are followed",
            "الالتزام بالمقاسات والألوان والقواعد الواردة في دليل السياسة"),
    ];
}

// The approved wording the badge page and the API may use. The guide forbids "ISO Certified", "ISO Approved",
// "Certified by ISO" and "ISO 9001 certificate" unless a certification body issued one.
public static class BadgeWording
{
    public const string DisclaimerEn = "A qualification badge issued by AIAETAR. It is not an ISO certificate issued by an accredited certification body.";
    public const string DisclaimerAr = "بادج تأهيل صادر عن المعهد الأمريكي للتعليم التطبيقي، وليس شهادة ISO صادرة عن جهة مانحة معتمدة.";

    public static readonly IReadOnlyList<string> ForbiddenPhrases =
    [
        "ISO Certified", "ISO Approved", "Certified by ISO", "ISO 9001 certificate",
    ];
}
