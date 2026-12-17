using Aiaetar.Data.Enums;

namespace Aiaetar.Services.Services.NotificationService;

// The R1 email catalogue from the scope ("كتالوج الرسائل"). This is the default wording; EmailTemplateSeeder writes
// it to the database, where it can be edited from the settings. Variables are fixed per template: an edit using
// an unknown one is refused, and the button's link is never editable.
public static class EmailTemplateCatalog
{
    public const string RegistrationConfirmation = "RegistrationConfirmation";
    public const string RegistrationConfirmationContract = "RegistrationConfirmationContract";
    public const string PaymentConfirmed = "PaymentConfirmed";
    public const string PaymentRejected = "PaymentRejected";
    public const string CohortReminder = "CohortReminder";
    public const string CertificateReady = "CertificateReady";
    public const string CertificateCorrected = "CertificateCorrected";
    public const string ExpiryReminder = "ExpiryReminder";
    public const string LostCertificates = "LostCertificates";
    public const string DailyDigest = "DailyDigest";
    public const string SecurityAlert = "SecurityAlert";
    public const string SecurityNotice = "SecurityNotice";
    public const string UserInvitation = "UserInvitation";
    public const string PasswordReset = "PasswordReset";

    // Labels and sample values for the template editor and its preview.
    public static readonly IReadOnlyDictionary<string, EmailVariable> Variables = new Dictionary<string, EmailVariable>
    {
        ["name"] = new("Recipient's name", "اسم المستلم", "أحمد محمد", "Ahmed Mohamed"),
        ["program"] = new("Program", "البرنامج", "إدارة الفنادق والضيافة", "Hotel & Hospitality Management"),
        ["cohortCode"] = new("Cohort code", "كود الدفعة", "PRG-DIP-001-2026-03", "PRG-DIP-001-2026-03"),
        ["startDate"] = new("Start date", "تاريخ البداية", "15 ديسمبر 2026", "15 December 2026"),
        ["endDate"] = new("End date", "تاريخ النهاية", "30 يناير 2027", "30 January 2027"),
        ["location"] = new("Place or online link", "المكان أو لينك الأونلاين", "مقر المعهد، الغردقة", "Institute premises, Hurghada"),
        ["facility"] = new("Facility", "المنشأة", "فندق البحر الأحمر", "Red Sea Hotel"),
        ["amount"] = new("Amount (EGP)", "المبلغ (جنيه)", "9,500", "9,500"),
        ["instapayNumber"] = new("InstaPay number", "رقم InstaPay", "01000000000", "01000000000"),
        ["instapayName"] = new("InstaPay account name", "اسم حساب InstaPay", "AIAETAR", "AIAETAR"),
        ["uploadUrl"] = new("Receipt upload link", "لينك رفع الإيصال", "https://aiaetar.com/receipt/…", "https://aiaetar.com/receipt/…"),
        ["linkExpiresAt"] = new("Link valid until", "اللينك صالح حتى", "14 ديسمبر 2026", "14 December 2026"),
        ["reference"] = new("Transaction reference", "رقم العملية", "IP12345678", "IP12345678"),
        ["confirmedAt"] = new("Confirmation date", "تاريخ التأكيد", "1 ديسمبر 2026", "1 December 2026"),
        ["reason"] = new("Reason", "السبب", "صورة الإيصال غير واضحة", "The receipt image isn't readable"),
        ["serial"] = new("Certificate number", "رقم الشهادة", "TRN-001-2026-00045", "TRN-001-2026-00045"),
        ["verifyUrl"] = new("Verification link", "رابط التحقق", "https://aiaetar.com/verify/H39EM9D14D", "https://aiaetar.com/verify/H39EM9D14D"),
        ["expiresAt"] = new("Expiry date", "تاريخ الانتهاء", "30 ديسمبر 2026", "30 December 2026"),
        ["contactUrl"] = new("Contact link", "لينك التواصل", "https://aiaetar.com/contact", "https://aiaetar.com/contact"),
        ["listUrl"] = new("Certificates link", "لينك الشهادات", "https://aiaetar.com/verify/holder/…", "https://aiaetar.com/verify/holder/…"),
        ["pendingCertificates"] = new("Certificates waiting", "شهادات مستنية", "3", "3"),
        ["pendingReceipts"] = new("Receipts waiting", "تحويلات مستنية", "5", "5"),
        ["oldestSince"] = new("Oldest waiting since", "أقدم واحدة من", "28 نوفمبر 2026", "28 November 2026"),
        ["dashboardUrl"] = new("Dashboard link", "لينك اللوحة", "https://admin.aiaetar.com", "https://admin.aiaetar.com"),
        ["event"] = new("What happened", "إيه اللي حصل", "تسجيل دخول من جهاز جديد", "A sign-in from a new device"),
        ["at"] = new("When", "امتى", "30 نوفمبر 2026، 10:15 ص (القاهرة)", "30 November 2026, 10:15 (Cairo)"),
        ["device"] = new("Device", "الجهاز", "Chrome على Windows · 41.33.12.0", "Chrome on Windows · 41.33.12.0"),
        ["actor"] = new("Done by", "بواسطة", "م. خالد", "Eng. Khaled"),
        ["notMeUrl"] = new("\"Not me\" link", "لينك «مش أنا»", "https://admin.aiaetar.com/not-me?token=…", "https://admin.aiaetar.com/not-me?token=…"),
        ["actionUrl"] = new("Link", "اللينك", "https://admin.aiaetar.com/set-password?…", "https://admin.aiaetar.com/set-password?…"),
    };

    public static readonly IReadOnlyList<EmailTemplateDefinition> All =
    [
        new(RegistrationConfirmation, "Registration and payment", "تأكيد التسجيل والدفع", EmailPriority.Normal, OptOutApplies: true,
            ["name", "program", "cohortCode", "startDate", "endDate", "location", "amount", "instapayNumber", "instapayName", "uploadUrl", "linkExpiresAt"],
            ButtonUrl: "uploadUrl",
            SubjectAr: "تأكيد التسجيل في {program}",
            SubjectEn: "Your registration for {program}",
            BodyAr: """
                السيد/ة {name}،

                تم تسجيلك في برنامج «{program}» (الدفعة {cohortCode})، من {startDate} إلى {endDate}، في {location}.

                المبلغ المطلوب: {amount} جنيه. يُرجى التحويل عبر InstaPay على الرقم {instapayNumber} باسم {instapayName}، ثم رفع صورة إيصال التحويل ورقم العملية من الزر أدناه. الرابط صالح حتى {linkExpiresAt}.
                """,
            BodyEn: """
                Dear {name},

                You are registered for “{program}” (cohort {cohortCode}), from {startDate} to {endDate}, at {location}.

                Amount due: EGP {amount}. Please transfer it by InstaPay to {instapayNumber} ({instapayName}), then upload the transfer receipt and its reference with the button below. The link is valid until {linkExpiresAt}.
                """,
            ButtonAr: "ارفع إيصال التحويل",
            ButtonEn: "Upload the receipt"),

        new(RegistrationConfirmationContract, "Registration (facility cohort)", "تأكيد التسجيل (دفعة منشأة)", EmailPriority.Normal, OptOutApplies: true,
            ["name", "program", "cohortCode", "startDate", "endDate", "location", "facility"],
            ButtonUrl: null,
            SubjectAr: "تأكيد التسجيل في {program}",
            SubjectEn: "Your registration for {program}",
            BodyAr: """
                السيد/ة {name}،

                تم تسجيلك في برنامج «{program}» ضمن دفعة {facility} (الدفعة {cohortCode})، من {startDate} إلى {endDate}، في {location}.
                """,
            BodyEn: """
                Dear {name},

                You are registered for “{program}” with {facility} (cohort {cohortCode}), from {startDate} to {endDate}, at {location}.
                """,
            ButtonAr: null,
            ButtonEn: null),

        new(PaymentConfirmed, "Payment received", "تأكيد استلام الدفع", EmailPriority.Normal, OptOutApplies: true,
            ["name", "program", "amount", "reference", "confirmedAt"],
            ButtonUrl: null,
            SubjectAr: "تم استلام دفعتك — {program}",
            SubjectEn: "Payment received — {program}",
            BodyAr: """
                السيد/ة {name}،

                تم تأكيد استلام مبلغ {amount} جنيه لبرنامج «{program}»، برقم العملية {reference}، بتاريخ {confirmedAt}.
                """,
            BodyEn: """
                Dear {name},

                We confirm receiving EGP {amount} for “{program}”, transaction reference {reference}, on {confirmedAt}.
                """,
            ButtonAr: null,
            ButtonEn: null),

        new(PaymentRejected, "Receipt not accepted", "رفض إيصال التحويل", EmailPriority.Normal, OptOutApplies: true,
            ["name", "program", "reason", "uploadUrl", "linkExpiresAt"],
            ButtonUrl: "uploadUrl",
            SubjectAr: "يلزم إعادة رفع إيصال التحويل — {program}",
            SubjectEn: "Please upload your receipt again — {program}",
            BodyAr: """
                السيد/ة {name}،

                تعذّر قبول إيصال التحويل الخاص ببرنامج «{program}» للسبب التالي: {reason}

                يُرجى رفع إيصال صحيح من الزر أدناه. الرابط صالح حتى {linkExpiresAt}.
                """,
            BodyEn: """
                Dear {name},

                We couldn't accept your transfer receipt for “{program}”: {reason}

                Please upload a correct receipt with the button below. The link is valid until {linkExpiresAt}.
                """,
            ButtonAr: "ارفع إيصالاً جديداً",
            ButtonEn: "Upload a new receipt"),

        new(CohortReminder, "Cohort starts tomorrow", "تذكير بميعاد الدفعة", EmailPriority.Low, OptOutApplies: true,
            ["name", "program", "startDate", "location"],
            ButtonUrl: null,
            SubjectAr: "تذكير: {program} يبدأ غداً",
            SubjectEn: "Reminder: {program} starts tomorrow",
            BodyAr: """
                السيد/ة {name}،

                نذكّرك بأن برنامج «{program}» يبدأ غداً، {startDate}، في {location}.
                """,
            BodyEn: """
                Dear {name},

                A reminder that “{program}” starts tomorrow, {startDate}, at {location}.
                """,
            ButtonAr: null,
            ButtonEn: null),

        new(CertificateReady, "Certificate ready", "الشهادة جاهزة", EmailPriority.Normal, OptOutApplies: false,
            ["name", "program", "serial", "verifyUrl"],
            ButtonUrl: "verifyUrl",
            SubjectAr: "شهادتك من AIAETAR جاهزة — {program}",
            SubjectEn: "Your AIAETAR certificate is ready",
            BodyAr: """
                السيد/ة {name}،

                يسعدنا إبلاغك بصدور شهادة «{program}» برقم {serial}.

                الشهادة مرفقة بصيغة PDF موقّعة رقمياً، ويمكن لأي جهة التحقق منها عبر الرمز المطبوع عليها.
                """,
            BodyEn: """
                Dear {name},

                Your certificate for “{program}” (No. {serial}) has been issued.

                The digitally signed PDF is attached and can be verified via the QR code printed on it.
                """,
            ButtonAr: "عرض الشهادة",
            ButtonEn: "View certificate"),

        new(CertificateCorrected, "Corrected certificate ready", "الشهادة المصححة جاهزة", EmailPriority.Normal, OptOutApplies: false,
            ["name", "program", "serial", "verifyUrl"],
            ButtonUrl: "verifyUrl",
            SubjectAr: "نسخة مصححة من شهادتك — {program}",
            SubjectEn: "A corrected copy of your certificate",
            BodyAr: """
                السيد/ة {name}،

                صدرت نسخة مصححة من شهادة «{program}» برقم {serial}، وهي تغني عن النسخة السابقة.

                الشهادة مرفقة بصيغة PDF موقّعة رقمياً، ويمكن لأي جهة التحقق منها عبر الرمز المطبوع عليها.
                """,
            BodyEn: """
                Dear {name},

                A corrected copy of your certificate for “{program}” (No. {serial}) has been issued. It replaces the previous one.

                The digitally signed PDF is attached and can be verified via the QR code printed on it.
                """,
            ButtonAr: "عرض الشهادة",
            ButtonEn: "View certificate"),

        new(ExpiryReminder, "Certificate expires soon", "تذكير انتهاء الصلاحية", EmailPriority.Low, OptOutApplies: true,
            ["name", "program", "serial", "expiresAt", "contactUrl"],
            ButtonUrl: "contactUrl",
            SubjectAr: "شهادتك تنتهي صلاحيتها في {expiresAt}",
            SubjectEn: "Your certificate expires on {expiresAt}",
            BodyAr: """
                السيد/ة {name}،

                تنتهي صلاحية شهادة «{program}» رقم {serial} في {expiresAt}. للتجديد، يُرجى التواصل مع المعهد.
                """,
            BodyEn: """
                Dear {name},

                Your certificate for “{program}” (No. {serial}) expires on {expiresAt}. To renew it, please contact the institute.
                """,
            ButtonAr: "تواصل مع المعهد",
            ButtonEn: "Contact the institute"),

        new(LostCertificates, "Lost certificate", "بدل فاقد", EmailPriority.High, OptOutApplies: false,
            ["name", "listUrl"],
            ButtonUrl: "listUrl",
            SubjectAr: "شهاداتك من AIAETAR",
            SubjectEn: "Your AIAETAR certificates",
            BodyAr: """
                السيد/ة {name}،

                بناءً على طلبك من صفحة التحقق، هذا رابط يعرض كل شهاداتك من المعهد مع ملفاتها. الرابط صالح لمدة 24 ساعة.

                إذا لم تطلب ذلك، يمكنك تجاهل هذه الرسالة.
                """,
            BodyEn: """
                Dear {name},

                As requested on the verification page, here is a link to all your certificates from the institute, with their files. It is valid for 24 hours.

                If you didn't ask for this, you can ignore this email.
                """,
            ButtonAr: "عرض شهاداتي",
            ButtonEn: "View my certificates"),

        new(DailyDigest, "Daily summary", "الملخص اليومي", EmailPriority.Normal, OptOutApplies: false,
            ["name", "pendingCertificates", "pendingReceipts", "oldestSince", "dashboardUrl"],
            ButtonUrl: "dashboardUrl",
            SubjectAr: "مستني اعتمادك: {pendingCertificates} شهادة و{pendingReceipts} تحويل",
            SubjectEn: "Waiting for you: {pendingCertificates} certificates, {pendingReceipts} transfers",
            BodyAr: """
                {name}،

                في انتظار اعتمادك {pendingCertificates} شهادة و{pendingReceipts} تحويل. أقدمها في الانتظار منذ {oldestSince}.
                """,
            BodyEn: """
                {name},

                Waiting for your approval: {pendingCertificates} certificates and {pendingReceipts} transfers. The oldest has waited since {oldestSince}.
                """,
            ButtonAr: "افتح اللوحة",
            ButtonEn: "Open the dashboard"),

        new(SecurityAlert, "Security alert", "تنبيه أمني", EmailPriority.High, OptOutApplies: false,
            ["name", "event", "at", "device", "notMeUrl"],
            ButtonUrl: "notMeUrl",
            SubjectAr: "تنبيه أمني: {event}",
            SubjectEn: "Security alert: {event}",
            BodyAr: """
                {name}،

                {event}
                الوقت: {at}
                الجهاز: {device}

                إذا لم يكن هذا أنت، اضغط الزر أدناه لإنهاء كل الجلسات المفتوحة على حسابك فوراً، ثم غيّر كلمة المرور.
                """,
            BodyEn: """
                {name},

                {event}
                When: {at}
                Device: {device}

                If this wasn't you, press the button below to end every open session on your account at once, then change your password.
                """,
            ButtonAr: "لم أكن أنا",
            ButtonEn: "This wasn't me"),

        new(SecurityNotice, "Security notice", "إشعار أمني", EmailPriority.High, OptOutApplies: false,
            ["name", "event", "at", "actor"],
            ButtonUrl: null,
            SubjectAr: "إشعار أمني: {event}",
            SubjectEn: "Security notice: {event}",
            BodyAr: """
                {name}،

                {event}
                الوقت: {at}
                بواسطة: {actor}

                إذا كان هذا غير متوقع، تواصل مع مدير النظام.
                """,
            BodyEn: """
                {name},

                {event}
                When: {at}
                By: {actor}

                If this is unexpected, contact the system administrator.
                """,
            ButtonAr: null,
            ButtonEn: null),

        new(UserInvitation, "Account invitation", "دعوة مستخدم", EmailPriority.High, OptOutApplies: false,
            ["name", "actionUrl"],
            ButtonUrl: "actionUrl",
            SubjectAr: "دعوة إلى نظام AIAETAR",
            SubjectEn: "Your AIAETAR account",
            BodyAr: """
                {name}،

                تم إنشاء حساب لك في نظام المعهد. اضغط الزر أدناه لاختيار كلمة المرور. الرابط صالح لمدة ٤٨ ساعة ويُستخدم مرة واحدة.
                """,
            BodyEn: """
                {name},

                An account has been created for you in the institute's system. Press the button below to choose your password. The link is valid for 48 hours and works once.
                """,
            ButtonAr: "اختر كلمة المرور",
            ButtonEn: "Choose your password"),

        new(PasswordReset, "Password reset", "استعادة كلمة المرور", EmailPriority.High, OptOutApplies: false,
            ["name", "actionUrl"],
            ButtonUrl: "actionUrl",
            SubjectAr: "استعادة كلمة المرور",
            SubjectEn: "Reset your password",
            BodyAr: """
                {name}،

                طلبت استعادة كلمة المرور. اضغط الزر أدناه لاختيار كلمة مرور جديدة. الرابط صالح لمدة ٤٨ ساعة ويُستخدم مرة واحدة.

                إذا لم تطلب ذلك، تجاهل هذه الرسالة؛ كلمة مرورك الحالية لم تتغير.
                """,
            BodyEn: """
                {name},

                You asked to reset your password. Press the button below to choose a new one. The link is valid for 48 hours and works once.

                If you didn't ask for this, ignore this email; your password hasn't changed.
                """,
            ButtonAr: "اختر كلمة مرور جديدة",
            ButtonEn: "Choose a new password"),
    ];

    private static readonly Dictionary<string, EmailTemplateDefinition> ByKey = All.ToDictionary(t => t.Key);

    public static EmailTemplateDefinition Get(string key) => ByKey[key];

    public static bool TryGet(string key, out EmailTemplateDefinition definition) => ByKey.TryGetValue(key, out definition!);
}

public sealed record EmailTemplateDefinition(
    string Key,
    string Name,
    string NameAr,
    EmailPriority Priority,
    bool OptOutApplies,
    string[] Variables,
    string? ButtonUrl,
    string SubjectAr,
    string SubjectEn,
    string BodyAr,
    string BodyEn,
    string? ButtonAr,
    string? ButtonEn);

public sealed record EmailVariable(string Label, string LabelAr, string SampleAr, string SampleEn);
