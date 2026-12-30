using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.CertificateService;

// The institute's 2026 template catalogue, as in docs/references/source/AIAETAR_20_Certificate_Templates_2026.docx
// and the prototype. CertificateTemplateSeeder writes it to the database in every environment and activates every
// R1a and R1b template; R1b added the facility holders the organisation templates need.
public static class TemplateCatalog
{
    public static readonly IReadOnlyList<TemplateDefinition> All =
    [
        new("TRN", "001", "Training Completion Certificate", "شهادة إتمام برنامج تدريبي", TemplateHolderKind.Person, RequiresEnrollment: true, ValidityMonths: null, Phase: "R1a", Fields: [],
            Intro: "يشهد المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية بأن", Lead: "قد أتم بنجاح البرنامج التدريبي بعنوان:", Subject: "{prog}", Tail: "بإجمالي عدد ساعات تدريبية قدرها {hours} ساعة، بعد استيفاء متطلبات البرنامج."),
        new("ATT", "002", "Certificate of Attendance", "شهادة حضور ومشاركة", TemplateHolderKind.Person, RequiresEnrollment: true, ValidityMonths: null, Phase: "R1a", Fields: [],
            Intro: "يشهد المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية بأن", Lead: "قد حضر وشارك في البرنامج / ورشة العمل:", Subject: "{prog}", Tail: "خلال الفترة من {from} إلى {to}، بإجمالي {hours} ساعة."),
        new("DIP", "003", "Professional Diploma Certificate", "شهادة الدبلوم المهني", TemplateHolderKind.Person, RequiresEnrollment: true, ValidityMonths: null, Phase: "R1a", Fields: [],
            Intro: "يشهد المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية بأن", Lead: "قد استكمل بنجاح متطلبات الدبلوم المهني في:", Subject: "{prog}", Tail: "بإجمالي {hours} ساعة تطبيقية، بعد استيفاء المقررات والتقييم والمشروع التطبيقي."),
        new("QLF", "004", "Professional Qualification Certificate", "شهادة التأهيل المهني", TemplateHolderKind.Person, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1a", Fields: ["field"],
            Intro: "يشهد المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية بأن", Lead: "قد استوفى متطلبات برنامج التأهيل المهني في مجال:", Subject: "{field}", Tail: "وفق منهجية التأهيل ومتطلبات التقييم وإثبات الكفاءة المحددة للبرنامج."),
        new("TOT", "005", "Training of Trainers Certificate", "شهادة إعداد وتأهيل المدربين", TemplateHolderKind.Person, RequiresEnrollment: true, ValidityMonths: null, Phase: "R1a", Fields: [],
            Intro: "يشهد المعهد بأن", Lead: "قد استكمل برنامج إعداد وتأهيل المدربين (TOT) في:", Subject: "{prog}", Tail: "متضمنًا مهارات التدريب والعرض وإعداد الحقائب التدريبية وإدارة الجلسات وقياس فاعلية التدريب."),
        new("IMS", "006", "Integrated Management System Qualification", "شهادة تأهيل نظم الإدارة المتكاملة", TemplateHolderKind.Both, RequiresEnrollment: false, ValidityMonths: 12, Phase: "R1b", Fields: ["scope"],
            Intro: "يشهد المعهد بأن", Lead: "قد استكمل برنامج التأهيل والمواءمة لنظام الإدارة المتكامل ضمن النطاق التالي:", Subject: "{scope}", Tail: "المراجع عند انطباقها: ISO 9001:2015 · ISO 14001:2015 · ISO 45001:2018 · ISO 22000:2018."),
        new("ORG", "007", "Organisational Qualification Certificate", "شهادة استكمال برنامج تأهيل المنشأة", TemplateHolderKind.Facility, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1b", Fields: ["scope", "sites"],
            Intro: "يشهد المعهد بأن المنشأة", Lead: "قد استكملت برنامج التأهيل المؤسسي في نطاق:", Subject: "{scope}", Tail: "ويشمل النطاق {sites} وفق نتائج المراجعة والتحقق الموثقة."),
        new("AUD", "008", "Internal Auditing Qualification", "شهادة التأهيل في المراجعة الداخلية", TemplateHolderKind.Person, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1a", Fields: ["field"],
            Intro: "يشهد المعهد بأن", Lead: "قد استكمل برنامج التأهيل في المراجعة الداخلية لنظم الإدارة:", Subject: "{field}", Tail: "ويشمل تخطيط المراجعة وتنفيذها وجمع الأدلة وتقييم عدم المطابقة وإعداد التقارير ومتابعة الإجراءات التصحيحية."),
        new("EXC", "009", "Institutional Excellence Certificate", "شهادة التميز المؤسسي", TemplateHolderKind.Facility, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1b", Fields: ["scope", "level", "from"],
            Intro: "يمنح المعهد هذه الشهادة إلى", Lead: "تقديرًا لتحقيق مستوى متميز في تطبيق ممارسات الجودة والتحسين المؤسسي وفق معايير:", Subject: "{scope}", Tail: "مستوى التميز: {level} | تاريخ التقييم: {from}."),
        new("APP", "010", "Certificate of Appreciation", "شهادة شكر وتقدير", TemplateHolderKind.Both, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1a", Fields: ["reason"],
            Intro: "يتقدم المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية بخالص الشكر والتقدير إلى", Lead: "تقديرًا لـ:", Subject: "{reason}", Tail: "وإسهامًا في دعم الجودة والتطوير والتأهيل المؤسسي."),
        new("QMS", "011", "Quality Management System Qualification", "شهادة تأهيل نظام إدارة الجودة", TemplateHolderKind.Both, RequiresEnrollment: false, ValidityMonths: 12, Phase: "R1b", Fields: ["scope"],
            Intro: "يشهد المعهد بأن", Lead: "قد استكمل برنامج التأهيل والمواءمة لنظام إدارة الجودة وفق المرجع:", Subject: "ISO 9001:2015", Tail: "في حدود النطاق المحدد بملف التأهيل: {scope}."),
        new("EMS", "012", "Environmental Management System Qualification", "شهادة تأهيل نظام الإدارة البيئية", TemplateHolderKind.Both, RequiresEnrollment: false, ValidityMonths: 12, Phase: "R1b", Fields: [],
            Intro: "يشهد المعهد بأن", Lead: "قد استكمل برنامج التأهيل والمواءمة لممارسات الإدارة البيئية وفق المرجع:", Subject: "ISO 14001:2015", Tail: "ويشمل النطاق إدارة الموارد والطاقة والمياه والمخلفات والالتزامات والآثار البيئية."),
        new("OHS", "013", "Occupational Health & Safety Qualification", "شهادة تأهيل الصحة والسلامة المهنية", TemplateHolderKind.Both, RequiresEnrollment: false, ValidityMonths: 12, Phase: "R1b", Fields: [],
            Intro: "يشهد المعهد بأن", Lead: "قد استكمل برنامج التأهيل والمواءمة لممارسات الصحة والسلامة المهنية وفق المرجع:", Subject: "ISO 45001:2018", Tail: "ويشمل تحديد المخاطر وتقييمها والوقاية والاستعداد للطوارئ ومتابعة الحوادث."),
        new("FSMS", "014", "Food Safety Management System Qualification", "شهادة تأهيل نظام إدارة سلامة الغذاء", TemplateHolderKind.Both, RequiresEnrollment: false, ValidityMonths: 12, Phase: "R1b", Fields: [],
            Intro: "يشهد المعهد بأن", Lead: "قد استكمل برنامج التأهيل والمواءمة في مجال سلامة الغذاء وفق المرجع:", Subject: "ISO 22000:2018", Tail: "ويشمل نطاق التأهيل مبادئ HACCP والممارسات الصحية ومراقبة درجات الحرارة والتتبع والتحكم في المخاطر."),
        new("HACCP", "015", "HACCP Implementation Qualification", "شهادة التأهيل في تطبيق نظام HACCP", TemplateHolderKind.Both, RequiresEnrollment: false, ValidityMonths: 12, Phase: "R1b", Fields: [],
            Intro: "يشهد المعهد بأن", Lead: "قد استكمل برنامج التأهيل في تطبيق مبادئ تحليل المخاطر ونقاط التحكم الحرجة:", Subject: "HACCP", Tail: "ويشمل تحليل المخاطر وتحديد نقاط التحكم والحدود الحرجة والمراقبة والتحقق والتوثيق."),
        new("CMP", "016", "Professional Competency Certificate", "شهادة الكفاءة المهنية", TemplateHolderKind.Person, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1a", Fields: ["field", "level"],
            Intro: "يشهد المعهد بأن", Lead: "قد استوفى متطلبات تقييم الكفاءة المهنية في تخصص:", Subject: "{field}", Tail: "بناءً على معايير التقييم والأدلة العملية ونتائج التقييم الموثقة. مستوى الكفاءة: {level}."),
        new("SPL", "017", "Professional Specialization Certificate", "شهادة التخصص المهني", TemplateHolderKind.Person, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1a", Fields: ["field"],
            Intro: "يشهد المعهد بأن", Lead: "قد استكمل متطلبات التخصص المهني في:", Subject: "{field}", Tail: "وفق المتطلبات المعرفية والتطبيقية والتقييم النهائي المحدد للبرنامج."),
        new("QSE", "018", "Quality & Service Excellence Certificate", "شهادة التميز في الجودة والخدمة", TemplateHolderKind.Facility, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1b", Fields: ["scope", "level", "from"],
            Intro: "يمنح المعهد هذه الشهادة إلى", Lead: "تقديرًا للتميز في تطبيق ممارسات الجودة وتحسين الخدمات ورفع مستوى رضا العملاء وفق:", Subject: "{scope}", Tail: "مستوى التميز: {level} | تاريخ المنح: {from}."),
        new("PAR", "019", "Institutional Partnership Certificate", "شهادة الشريك المؤسسي", TemplateHolderKind.Facility, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1b", Fields: ["reason"],
            Intro: "يتشرف المعهد بمنح هذه الشهادة إلى", Lead: "تقديرًا للشراكة والتعاون المؤسسي في:", Subject: "{reason}", Tail: "دعم برامج التدريب والتأهيل المهني وتطوير نظم الإدارة والجودة والتميز المؤسسي."),
        new("QSA", "020", "AIAETAR Quality Star Award", "جائزة نجمة الجودة", TemplateHolderKind.Facility, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1b", Fields: ["level", "from"],
            Intro: "يمنح المعهد هذه الجائزة إلى", Lead: "تقديرًا للتميز في تطبيق ممارسات الجودة والتحسين المستمر وفق برنامج:", Subject: "AIAETAR-QSA-REG-001", Tail: "مستوى الجائزة: {level} | تاريخ المنح: {from}."),
        // His own award document (2026-12-08): the wording is his, the layout is AwardCertificateHtmlBuilder.
        new("QLE", "021", "AIAETAR Quality Leadership & Excellence Award", "شهادة تقدير وريادة في نشر ثقافة الجودة", TemplateHolderKind.Person, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1a", Fields: ["tier", "org"],
            Intro: "تقديرًا لريادته الاستراتيجية ورؤيته الملهمة وجهوده المتميزة في دعم ونشر ثقافة الجودة في تشييد وتطوير مباني الإقامات الفاخرة والمنتجعات الصحية والمجتمعات العمرانية المتكاملة، وتعزيز مفاهيم التميز المؤسسي والتحسين المستمر، وترسيخ الممارسات الإدارية والتشغيلية المستدامة.",
            Lead: "Presented in recognition of visionary strategic leadership and outstanding efforts in promoting Quality Culture in the construction and development of Luxury Residences, Health Resorts, and integrated communities, advancing Institutional Excellence, and encouraging Continual Improvement and Sustainable Management Practices.",
            Subject: "{tier} — GOLD QUALITY LEADERSHIP (الريادة في نشر ثقافة الجودة)",
            Tail: ""),
        // The facility qualification certificate, one template per language: each prints in its own language only.
        // The layout is FacilityQualificationHtmlBuilder.
        new("FQA", "022", "Facility Qualification Completion Certificate (Arabic)", "شهادة إتمام تأهيل منشأة", TemplateHolderKind.Facility, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1b", Fields: ["company", "field", "standard", "scope", "reviewer", "reviewerTitle", "reviewerLicense"],
            Intro: "يشهد المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية (AIAETAR) بأن المنشأة", Lead: "قد أتمت متطلبات برنامج التأهيل، وفقاً لنطاق البرنامج والأدلة والوثائق التي تمت مراجعتها، في مجال", Subject: "{field}", Tail: "المرجع الفني: {standard}"),
        new("FQE", "023", "Facility Qualification Completion Certificate", "شهادة إتمام تأهيل منشأة (إنجليزي)", TemplateHolderKind.Facility, RequiresEnrollment: false, ValidityMonths: null, Phase: "R1b", Fields: ["company", "field", "standard", "scope", "reviewer", "reviewerTitle", "reviewerLicense"],
            Intro: "The American Institute for Applied Education for Tourism & Administrative Research (AIAETAR) hereby attests that", Lead: "has completed the requirements of the qualification program, in accordance with the program scope, reviewed evidence, and documentation, in the field of", Subject: "{field}", Tail: "Technical reference: {standard}"),
    ];

    // Labels for template fields, in both languages.
    public static readonly IReadOnlyDictionary<string, (string En, string Ar)> FieldLabels = new Dictionary<string, (string, string)>
    {
        ["field"] = ("Field or specialty", "المجال أو التخصص"),
        ["scope"] = ("Scope", "النطاق"),
        ["sites"] = ("Departments and sites covered", "الإدارات والمواقع المشمولة"),
        ["level"] = ("Level", "المستوى"),
        ["reason"] = ("Reason / nature of the partnership", "السبب / طبيعة الشراكة"),
        ["from"] = ("Date", "التاريخ"),
        ["prog"] = ("Program", "البرنامج"),
        ["hours"] = ("Hours", "الساعات"),
        ["to"] = ("To", "إلى"),
        ["tier"] = ("Tier", "الفئة"),
        ["company"] = ("Company (the facility prints under it as its project)", "الشركة (واسم المنشأة بيتطبع تحتها كمشروع)"),
        ["standard"] = ("Technical reference (standard)", "المرجع الفني (المواصفة)"),
        ["reviewer"] = ("Technical reviewer", "المراجع الفني"),
        ["reviewerTitle"] = ("Reviewer's job title", "وظيفة المراجع الفني"),
        ["reviewerLicense"] = ("Reviewer's license number", "رقم ترخيص المراجع الفني"),
        ["org"] = ("Organisation / company", "الجهة / الشركة"),
    };
}

public sealed record TemplateDefinition(
    string TypeCode,
    string Number,
    string Name,
    string NameAr,
    TemplateHolderKind HolderKind,
    bool RequiresEnrollment,
    int? ValidityMonths,
    string Phase,
    string[] Fields,
    string Intro,
    string Lead,
    string Subject,
    string Tail);
