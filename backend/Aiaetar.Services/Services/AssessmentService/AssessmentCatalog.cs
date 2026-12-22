namespace Aiaetar.Services.Services.AssessmentService;

// The FAR form: 78 items in 11 groups, the seven gates, the standards, the scope areas and the ten plan actions.
// An item's position is what stored answers point at: reword an item freely, but never renumber or reuse a position.
public static class AssessmentCatalog
{
    public enum Party
    {
        Owner,
        Operator,
        Facilities,
        All,
    }

    public sealed record Term(string Code, string Name, string NameAr);

    public sealed record Item(int Position, int Group, string Text, string TextAr, Party Party, bool Critical);

    public sealed record Gate(int Number, string Name, string NameAr, int[] Groups);

    public sealed record PlanAction(int Position, string Text, string TextAr, string Responsible, string ResponsibleAr, bool Critical);

    private sealed record Group(string Name, string NameAr, (string Text, string TextAr, Party Party, bool Critical)[] Items);

    private const Party O = Party.Owner;
    private const Party P = Party.Operator;
    private const Party F = Party.Facilities;
    private const Party A = Party.All;

    private static readonly Group[] Source =
    [
        new("Structure and authorities", "الهيكل والصلاحيات",
        [
            ("Approved organisation chart showing how the owner, the operator and facilities management relate", "هيكل تنظيمي معتمد يوضح علاقة المالك والمشغّل والمرافق", A, false),
            ("Valid matrix of administrative and financial authorities", "مصفوفة صلاحيات واعتمادات مالية وإدارية سارية", O, false),
            ("Shared responsibility matrix (RACI) without overlaps", "مصفوفة مسؤوليات مشتركة RACI من غير تعارض", A, false),
            ("A named site manager and a management representative", "تعيين مدير مسؤول عن الموقع وممثل للإدارة", P, false),
            ("Valid operation and facilities contracts with a defined scope", "عقود التشغيل والمرافق سارية ونطاقها محدد", O, false),
            ("Approved escalation path for critical cases", "آلية تصعيد معتمدة للحالات الحرجة", P, false),
        ]),
        new("Procedures and records", "الإجراءات والسجلات",
        [
            ("Master list of approved documents and their revisions", "قائمة رئيسية بالوثائق المعتمدة وإصداراتها", P, false),
            ("Standard operating procedures (SOP) for every main activity", "إجراءات تشغيل قياسية SOP لكل نشاط أساسي", P, false),
            ("Document revision control and withdrawal of obsolete copies", "ضبط إصدار الوثائق وسحب النسخ الملغاة", P, false),
            ("Operating procedures available in a language the staff understand", "إجراءات التشغيل متاحة بلغة يفهمها العاملون", P, false),
            ("Execution records complete and signed", "سجلات التنفيذ مكتملة وموقّعة", P, false),
            ("Record retention periods and backups", "مدد حفظ السجلات والنسخ الاحتياطية", P, false),
            ("Approved risk register, reviewed periodically", "سجل مخاطر معتمد ومراجع دوريًا", A, false),
            ("Change management procedure", "إجراء إدارة التغيير", P, false),
        ]),
        new("Handover and assets", "التسليم والأصول",
        [
            ("Signed handover minutes for buildings and systems", "محاضر تسليم المباني والأنظمة موقّعة", O, true),
            ("As-built drawings and copies of the operating manuals", "رسومات As-Built ونسخ أدلة التشغيل", O, false),
            ("Complete, coded asset register", "سجل أصول مكوّد وكامل", F, false),
            ("Approved preventive maintenance plan (PPM)", "خطة صيانة وقائية معتمدة PPM", F, false),
            ("Warranties and their expiry dates recorded", "الضمانات وتواريخ انتهائها مسجلة", O, false),
            ("Snag list with closing dates", "قائمة الملاحظات Snag List بمواعيد إغلاق", O, false),
            ("Critical spare parts available with a set minimum stock", "قطع غيار حرجة متاحة ومحدد حدها الأدنى", F, false),
        ]),
        new("Signage", "اللوحات والإرشادات",
        [
            ("Direction signs at entrances and corridors", "لوحات الإرشاد عند المداخل والممرات", F, false),
            ("Emergency exit signs lit and visible", "لوحات مخارج الطوارئ مضيئة وظاهرة", F, true),
            ("Warning signs in electrical and plant rooms", "لوحات التحذير في غرف الكهرباء والماكينات", F, false),
            ("Evacuation maps displayed and up to date", "خرائط الإخلاء معلّقة ومحدثة", F, false),
            ("Signs in Arabic and English with one identity", "اللوحات بالعربي والإنجليزي وبهوية موحدة", P, false),
            ("Guidance and access routes for people with disabilities", "إرشادات ذوي الإعاقة ومسارات الوصول", O, false),
        ]),
        new("Fire, safety and evacuation", "الحريق والسلامة والإخلاء",
        [
            ("Fire alarm and firefighting systems tested and approved", "اختبار أنظمة إنذار الحريق والإطفاء واعتمادها", O, true),
            ("Emergency exits and evacuation routes sound and unobstructed", "مخارج الطوارئ ومسارات الإخلاء سليمة وغير معاقة", F, true),
            ("Approved emergency and evacuation plan with a documented drill", "خطة طوارئ وإخلاء معتمدة وتمرين إخلاء موثق", P, true),
            ("Permits to work (PTW) and personal protective equipment", "تصاريح العمل PTW ومعدات الوقاية الشخصية", F, false),
            ("Fire extinguishers inspected and placed by risk", "طفايات الحريق مفحوصة وموزعة حسب الخطورة", F, true),
            ("Occupational safety risk assessment for every activity", "تقييم مخاطر السلامة المهنية لكل نشاط", P, false),
            ("Register of accidents and injuries and their investigation", "سجل الحوادث والإصابات والتحقيق فيها", P, false),
            ("First aid supplies and trained first aiders", "الإسعافات الأولية ومسعفون مدربون", P, false),
        ]),
        new("Security and low current", "الأمن والتيار الخفيف",
        [
            ("Surveillance cameras cover the critical points", "كاميرات المراقبة تغطي النقاط الحرجة", F, false),
            ("Access control and visitor log", "التحكم في الدخول وسجل الزوار", P, false),
            ("Recording retention period and who may view recordings", "فترة حفظ التسجيلات وصلاحية الاطلاع عليها", P, false),
            ("Intercom, networks and alarm tested", "اختبار الإنترفون والشبكات والإنذار", F, false),
            ("Guard rota and post instructions", "خطة تعاقب الحراسة وتعليمات المواقع", P, false),
        ]),
        new("People and competence", "العاملون والكفاءة",
        [
            ("Approved job descriptions for every role", "أوصاف وظيفية معتمدة لكل الوظائف", P, false),
            ("Valid professional certificates for staff", "شهادات العاملين المهنية سارية", P, false),
            ("Annual training plan and attendance records", "خطة تدريب سنوية وسجلات حضور", P, false),
            ("Safety and emergency training for all staff", "تدريب السلامة والطوارئ لكل العاملين", P, true),
            ("Documented competence assessment after training", "تقييم كفاءة موثق بعد التدريب", P, false),
        ]),
        new("Cleaning and pest control", "النظافة والآفات",
        [
            ("Signed daily and periodic cleaning schedules", "جداول نظافة يومية ودورية موقّعة", F, false),
            ("Chemicals labelled and safety data sheets (SDS) available", "المواد الكيميائية معرّفة وبطاقات SDS متاحة", F, false),
            ("Valid pest control contract and visit reports", "عقد مكافحة آفات ساري وتقارير زيارات", F, false),
            ("Waste management, sorting and licensed transport", "إدارة المخلفات والفصل والنقل المرخص", F, false),
            ("Cleaning quality inspection and handling of remarks", "فحص جودة النظافة ومعالجة الملاحظات", P, false),
        ]),
        new("Performance and improvement", "الأداء والتحسين",
        [
            ("Approved key performance indicators (KPI) and targets", "مؤشرات أداء KPIs معتمدة ومستهدفات", P, false),
            ("Resident satisfaction and complaints measured", "قياس رضا المقيمين والشكاوى", P, false),
            ("Monthly performance reports to the owner", "تقارير أداء شهرية للمالك", P, false),
            ("Approved internal audit programme", "برنامج مراجعة داخلية معتمد", A, false),
            ("Management review and follow-up of its decisions", "مراجعة الإدارة ومتابعة قراراتها", A, false),
            ("Follow-up of the effectiveness of corrective actions", "متابعة فاعلية الإجراءات التصحيحية", A, false),
        ]),
        new("Licences and legal readiness", "التراخيص والجاهزية القانونية",
        [
            ("Valid operating licence", "رخصة التشغيل سارية", O, true),
            ("Civil defence approval", "موافقة الحماية المدنية", O, true),
            ("Elevator and boiler licences and inspection", "تراخيص المصاعد والغلايات وفحصها", O, true),
            ("Insurance and civil liability policies", "وثائق التأمين والمسؤولية المدنية", O, false),
            ("Environmental and waste obligations", "التزامات البيئة والمخلفات", O, false),
            ("Social insurance and employment contracts", "التأمينات الاجتماعية وعقود العاملين", P, false),
        ]),
        new("Pilot operation", "التشغيل التجريبي",
        [
            ("Approved pilot operation plan", "خطة تشغيل تجريبي معتمدة", A, false),
            ("Pilot operation team and its duties", "فريق التشغيل التجريبي ومهامه", P, false),
            ("Power failure and generator test", "تجربة انقطاع الكهرباء وتشغيل المولد", F, true),
            ("Elevator test, including failure cases", "تجربة المصاعد وحالات التعطل", F, true),
            ("Water and fire pump test", "تجربة مضخات المياه والحريق", F, true),
            ("Air conditioning and ventilation test under load", "تجربة التكييف والتهوية تحت الحمل", F, false),
            ("Full reception and check-in trial", "تجربة استقبال وتسكين كاملة", P, false),
            ("Maintenance request trial and response time", "تجربة تسجيل طلبات الصيانة وزمن الاستجابة", F, false),
            ("Resident complaint and escalation trial", "تجربة شكاوى المقيمين والتصعيد", P, false),
            ("Access and security systems trial", "تجربة أنظمة الدخول والأمن", F, false),
            ("Full timed evacuation drill", "تجربة إخلاء كاملة بالتوقيت", A, true),
            ("Communications and information systems trial", "تجربة الاتصالات وأنظمة المعلومات", P, false),
            ("Shared services and swimming pool trial", "تجربة الخدمات المشتركة وحمام السباحة", F, false),
            ("Cleaning and waste management trial", "تجربة النظافة وإدارة المخلفات", F, false),
            ("Pilot operation remarks closed", "إغلاق ملاحظات التشغيل التجريبي", A, false),
            ("Pilot operation acceptance minutes", "محضر قبول التشغيل التجريبي", A, true),
        ]),
    ];

    public static readonly IReadOnlyList<(string Name, string NameAr)> Groups = Source.Select(g => (g.Name, g.NameAr)).ToList();

    public static readonly IReadOnlyList<Item> Items = Source
        .SelectMany((g, index) => g.Items.Select(i => (Group: index, Item: i)))
        .Select((x, index) => new Item(index + 1, x.Group, x.Item.Text, x.Item.TextAr, x.Item.Party, x.Item.Critical))
        .ToList();

    // The groups each gate reads (indexes into Groups). The last gate reads every critical item instead.
    public static readonly IReadOnlyList<Gate> Gates =
    [
        new(1, "Licences and approvals", "التراخيص والموافقات", [9]),
        new(2, "Fire and safety", "الحريق والسلامة", [4]),
        new(3, "Technical systems and facilities", "الأنظمة الفنية والمرافق", [2, 5, 7]),
        new(4, "Governance and management", "الحوكمة والإدارة", [0, 1, 8]),
        new(5, "Competence and human resources", "الكفاءة والموارد البشرية", [6]),
        new(6, "Technical handover and pilot operation", "التسليم الفني والتشغيل التجريبي", [10]),
        new(7, "Final review and critical impediments", "المراجعة النهائية والموانع الحرجة", []),
    ];

    public static readonly IReadOnlyList<Term> Standards =
    [
        new("ISO9001", "ISO 9001 · Quality", "ISO 9001 · الجودة"),
        new("ISO45001", "ISO 45001 · Occupational safety", "ISO 45001 · السلامة المهنية"),
        new("ISO22000", "ISO 22000 · Food safety", "ISO 22000 · سلامة الغذاء"),
        new("ISO19011", "ISO 19011 · Auditing guidelines", "ISO 19011 · إرشادات المراجعة"),
        new("EGLAW", "Egyptian legal requirements", "المتطلبات القانونية المصرية"),
        new("CONTRACTS", "Contracts and scopes of work", "العقود ونطاقات العمل"),
    ];

    public static readonly IReadOnlyList<Term> Areas =
    [
        new("governance", "Governance", "الحوكمة"),
        new("operations", "Operations", "التشغيل"),
        new("facilities", "Facilities", "المرافق"),
        new("safety", "Safety", "السلامة"),
        new("electrical", "Electrical", "الكهرباء"),
        new("mechanical", "Mechanical", "الميكانيكا"),
        new("elevators", "Elevators", "المصاعد"),
        new("security", "Security", "الأمن"),
        new("hr", "Human resources", "الموارد البشرية"),
        new("cleaning", "Cleaning", "النظافة"),
        new("suppliers", "Suppliers", "الموردون"),
        new("risk", "Risk", "المخاطر"),
        new("documents", "Document control", "ضبط الوثائق"),
        new("performance", "Performance", "الأداء"),
        new("residents", "Resident services", "خدمة المقيمين"),
        new("handover", "Handover", "التسليم"),
        new("readiness", "Readiness", "الجاهزية"),
    ];

    public static readonly IReadOnlyList<PlanAction> PlanActions =
    [
        new(1, "Complete the mandatory licences and approvals", "استكمال التراخيص والموافقات الإلزامية", "Owner", "المالك", true),
        new(2, "Complete fire and safety systems tests", "استكمال اختبارات أنظمة الحريق والسلامة", "Owner / facilities", "المالك / المرافق", true),
        new(3, "Complete elevator and technical systems tests", "استكمال اختبارات المصاعد والأنظمة الفنية", "Owner / facilities", "المالك / المرافق", true),
        new(4, "Complete the technical handover documents", "استكمال مستندات التسليم الفني", "Owner / facilities", "المالك / المرافق", false),
        new(5, "Complete the application of operating procedures", "استكمال تطبيق إجراءات التشغيل", "Operator", "المشغّل", false),
        new(6, "Complete the asset register and maintenance plan", "استكمال سجل الأصول وخطة الصيانة", "Facilities", "المرافق", false),
        new(7, "Complete the shared responsibilities matrix", "استكمال مصفوفة المسؤوليات المشتركة", "Operator / facilities", "المشغّل / المرافق", false),
        new(8, "Complete training and competence records", "استكمال سجلات التدريب والكفاءة", "Operator / facilities", "المشغّل / المرافق", false),
        new(9, "Verify the effectiveness of corrective actions", "التحقق من فاعلية الإجراءات التصحيحية", "Implementing party, with quality", "الجهة المنفذة مع الجودة", false),
        new(10, "Hold a joint final readiness review", "عقد مراجعة جاهزية نهائية مشتركة", "All parties", "كل الأطراف", true),
    ];

    public static (string Name, string NameAr) PartyName(Party party) => party switch
    {
        Party.Owner => ("Owner", "المالك"),
        Party.Operator => ("Operator", "المشغّل"),
        Party.Facilities => ("Facilities management", "إدارة المرافق"),
        _ => ("All parties", "كل الأطراف"),
    };
}
