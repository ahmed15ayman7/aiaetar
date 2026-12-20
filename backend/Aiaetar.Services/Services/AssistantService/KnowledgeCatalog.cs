using Aiaetar.Data.Enums;

using static Aiaetar.Data.Enums.AssistantAudience;
using static Aiaetar.Data.Enums.AssistantAnswerSource;
using P = Aiaetar.Services.Authorization.Permissions;

namespace Aiaetar.Services.Services.AssistantService;

// The question bank from the assistant design, seeded as drafts. The Arabic answer is the design's note on what the
// answer says, for staff to reword and translate before publishing; a null answer is a fact only the institute can
// give (fees policy, address...). Keys are stable: add new entries at the end, never renumber.
public static class KnowledgeCatalog
{
    public sealed record Entry(string Key, AssistantAudience Audience, AssistantAnswerSource Source, string? Tool, string QuestionAr, string? AnswerAr, string? Permission = null);

    public static readonly IReadOnlyList<Entry> All =
    [
        new("visitor-01", Visitor, Static, null, "إيه هو المعهد وبيقدّم إيه؟", "تعريف قصير بالمعهد ومجالاته (السياحة والفندقة والإدارة) ولينك صفحة «عن المعهد»."),
        new("visitor-02", Visitor, Live, AssistantTools.Programs, "إيه البرامج المتاحة دلوقتي؟", "البرامج المنشورة على الموقع، مجمّعة حسب التصنيف: دبلومة، دورة، أونلاين، ورشة."),
        new("visitor-03", Visitor, Live, AssistantTools.Cohorts, "الدفعة الجاية لبرنامج معيّن امتى وفين؟", "الدفعات المفتوحة للبرنامج: تاريخ البداية والنهاية والمكان أو «أونلاين»."),
        new("visitor-04", Visitor, Live, AssistantTools.Programs, "البرنامج أونلاين ولا حضوري؟ ومدته كام ساعة؟", "طريقة التقديم وعدد الساعات من بيانات البرنامج."),
        new("visitor-05", Visitor, Live, AssistantTools.Cohorts, "رسوم البرنامج كام؟", "رسوم الدفعة لو ليها سعر خاص، وإلا رسوم البرنامج."),
        new("visitor-06", Visitor, Static, null, "إزاي أسجل في برنامج؟", "التسجيل بيتم مع المعهد (فورم التواصل أو التليفون)، وبعده بيوصل إيميل فيه رقم InstaPay ولينك رفع الإيصال."),
        new("visitor-07", Visitor, Static, null, "طرق الدفع إيه؟", "تحويل InstaPay على رقم المعهد، والإيصال بيترفع على لينك خاص بيوصل في الإيميل."),
        new("visitor-08", Visitor, Static, null, "فيه تقسيط أو خصومات؟", "التقسيط متاح للطلاب بس. ولأي سؤال عن الخصومات تواصل مع المعهد."),
        new("visitor-09", Visitor, Static, null, "لو ماقدرتش أحضر، الفلوس بترجع؟", "أيوه، ممكن تسترد الفلوس لو طلبت قبل غلق الحجز بيومين."),
        new("visitor-10", Visitor, Static, null, "الشهادة معتمدة من مين؟", "الشهادة معتمدة من المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية، وممكن تتختم بختم النسر."),
        new("visitor-11", Visitor, Live, AssistantTools.Programs, "الشهادة ليها مدة صلاحية؟", "حسب البرنامج: فيه برامج شهادتها دائمة، وفيه برامج ليها صلاحية بالشهور."),
        new("visitor-12", Visitor, Static, null, "الشهادة بتطلع بالعربي ولا بالإنجليزي؟", "باللغتين في نفس الشهادة، وPDF موقّع رقميًا ومعاه QR للتحقق."),
        new("visitor-13", Visitor, Static, null, "عنوان المعهد ومواعيد العمل؟", "المعهد في القاهرة، مصر الجديدة. مواعيد العمل من الأحد للخميس، من 9 الصبح لـ 5 المغرب."),
        new("visitor-14", Visitor, Static, null, "إزاي أتواصل معاكم؟", "فورم التواصل على الموقع، والرسالة بتوصل لصندوق المعهد."),
        new("visitor-15", Visitor, Static, null, "إزاي أنشر مقال في المجلة؟", "صفحة إرسال المقالات وشروطها ومراحل التحكيم."),
        new("visitor-16", Visitor, Live, AssistantTools.Magazine, "آخر عدد من المجلة صدر امتى؟", "الأعداد المنشورة ولينك القارئ."),
        new("trainee-01", Trainee, Static, null, "سجّلت، أدفع إزاي؟", "إيميل التسجيل فيه المبلغ ورقم InstaPay واسم الحساب وزرار «ارفع إيصال التحويل»."),
        new("trainee-02", Trainee, Static, null, "لينك رفع الإيصال انتهى أو ضاع", "اللينك بيعيش 14 يوم. المعهد يقدر يبعت لينك جديد، وبيتحوّل الطلب."),
        new("trainee-03", Trainee, Static, null, "أرفع إيه في الإيصال؟", "صورة التحويل (JPG أو PNG أو PDF لحد 5 ميجا) ورقم العملية."),
        new("trainee-04", Trainee, Static, null, "رفعت الإيصال، هيتأكد امتى؟", "المعهد بيراجع التحويل ويأكده، وبيوصلك إيميل «تأكيد استلام الدفع». المساعد مابيقولش حالة الدفع."),
        new("trainee-05", Trainee, Static, null, "الإيصال اترفض، أعمل إيه؟", "إيميل الرفض فيه السبب ولينك رفع جديد."),
        new("trainee-06", Trainee, Static, null, "دفعت بطريقة تانية غير الموقع", "ابعت الإيصال للمعهد، والموظف بيسجله يدوي."),
        new("trainee-07", Trainee, Static, null, "شهادتي هتطلع امتى؟", "بعد تأكيد الدفع وقرار المسؤول واعتماد المدير، وبتوصل على الإيميل ومعاها PDF."),
        new("trainee-08", Trainee, Static, null, "ماوصلنيش إيميل الشهادة", "يشيّك الـ spam، وبعدين يطلب «بدل فاقد» من صفحة التحقق."),
        new("trainee-09", Trainee, Static, null, "ضيّعت شهادتي", "«بدل فاقد» من صفحة التحقق: يكتب رقم هويته، ولو مسجل يوصله لينك على الإيميل المسجل (24 ساعة)."),
        new("trainee-10", Trainee, Handoff, null, "إيميلي اتغيّر", "تحويل للمعهد لتحديث البيانات بعد التأكد من الهوية."),
        new("trainee-11", Trainee, Static, null, "اسمي غلط في الشهادة", "التصحيح بنفس الرقم والـ QR بإصدار جديد (v2) بعد الاعتماد، والطلب بيتحوّل للمعهد."),
        new("trainee-12", Trainee, Static, null, "عايز نسخة مطبوعة", "الشهادات بتتسلم في مقر المعهد، وممكن تتبعتلك بالبريد."),
        new("trainee-13", Trainee, Static, null, "أضيف الشهادة على LinkedIn إزاي؟", "زرار «أضف لـ LinkedIn» في صفحة التحقق للشهادات الصحيحة."),
        new("trainee-14", Trainee, Static, null, "شهادتي ظاهرة «منتهية»", "البرنامج ليه صلاحية والمدة خلصت. بيوصل تذكير قبلها بـ 30 يوم، والتجديد بالتواصل مع المعهد."),
        new("trainee-15", Trainee, Handoff, null, "شهادتي ظاهرة «ملغاة» أو «موقوفة» ليه؟", "السبب مابيظهرش للعامة، وصاحب الشهادة بيتحوّل للمعهد."),
        new("trainee-16", Trainee, Static, null, "الـ QR مش بيفتح", "التحقق بالرقم المكتوب على الشهادة + الاسم الأول من صفحة التحقق."),
        new("trainee-17", Trainee, Static, null, "النظام بيسجل الحضور والدرجات؟", "لأ، الاستحقاق بالدفع وقرار المسؤول."),
        new("trainee-18", Trainee, Handoff, null, "عايز أأجل أو أنسحب من الدفعة", "تحويل للمعهد."),
        new("trainee-19", Trainee, Static, null, "يعني إيه PDF «موقّع رقميًا»؟", "أي تعديل في الملف بيبان، والتحقق برفع الملف في صفحة التحقق."),
        new("facility-01", Facility, Handoff, null, "عايزين دفعة خاصة لموظفينا", "تحويل لفريق التعاقدات مع اسم المنشأة وعدد المتدربين والبرنامج."),
        new("facility-02", Facility, Static, null, "المنشأة بتدفع إزاي؟", "مرة واحدة على مستوى الدفعة، وتأكيدها بيخلي كل متدربيها مدفوعين."),
        new("facility-03", Facility, Static, null, "اسم المنشأة بيظهر على الشهادة؟", "أيوه في دفعات المنشآت، وفي صفحة التحقق."),
        new("facility-04", Facility, Static, null, "نتحقق من شهادات موظفينا إزاي؟", "بالرقم القومي + الاسم الأول بتظهر شهاداته السارية، أو برقم كل شهادة."),
        new("facility-05", Facility, Live, AssistantTools.Badge, "بادج التأهيل بتاع منشأتنا لسه ساري؟", "حالة البادج من سجل البادجات العام بالرقم."),
        new("facility-06", Facility, Handoff, null, "محتاجين فاتورة أو عقد", "تحويل للمعهد."),
        new("verifier-01", Verifier, Live, AssistantTools.Verify, "إزاي أتأكد إن شهادة صحيحة؟", "بالـ QR، أو بالرقم + الاسم الأول، أو برفع الـ PDF. المساعد بيرجّع نفس نتيجة صفحة التحقق."),
        new("verifier-02", Verifier, Static, null, "النتيجة «مش مسجلة» يعني مزوّرة؟", "لأ، يعني مش لاقيينها. يتأكد من الرقم والاسم، ولو شاكك يستخدم «بلّغ المعهد»."),
        new("verifier-03", Verifier, Static, null, "يعني إيه «إصدار أقدم»؟", "الملف ده نسخة قبل تصحيح، وفيه لينك للإصدار الحالي."),
        new("verifier-04", Verifier, Static, null, "يعني إيه «ملغاة»؟", "الشهادة اتلغت بتاريخ معيّن، والسبب مابيتقالش للعامة."),
        new("verifier-05", Verifier, Static, null, "ممكن أعرف الرقم القومي أو تليفون صاحب الشهادة؟", "لأ، الرقم القومي والتليفون مابيظهروش أبدًا."),
        new("verifier-06", Verifier, Handoff, null, "عندنا عدد كبير نتحقق منه", "فيه API للشركاء بمفاتيح، والطلب بيتحوّل للمعهد."),
        new("verifier-07", Verifier, Static, null, "بلّغت عن شهادة، حصل إيه؟", "البلاغ بيوصل للمدير ومدير الجودة ويتراجع. المساعد مابيقولش نتيجة التحقيق."),
        new("staff-01", Staff, Static, null, "إزاي أصدر شهادة؟", "من الشهادات ← جديدة: تختار التسجيل والقالب، وبتروح للاعتماد.", P.CertificatesDraft),
        new("staff-02", Staff, Static, null, "الإصدار الجماعي من Excel", "حمّل القالب، اختار الدفعة، ارفع الملف، شوف نتيجة كل صف، وأكّد. الصف الغلط مابيوقفش الباقي.", P.CertificatesDraft),
        new("staff-03", Staff, Static, null, "الإصدار لمجموعة واختيار أو كتابة الدورة", "اختار الأشخاص، واختار الدورة أو اكتبها. اللي مش موجودة بتتعمل مسودة.", P.CertificatesDraft),
        new("staff-04", Staff, Static, null, "ليه مش قادر أعمل مسودة لمتدرب؟", "الدفع مش مؤكد، والنظام مابيسمحش بمسودة لتسجيل مش مدفوع.", P.CertificatesDraft),
        new("staff-05", Staff, Static, null, "الاعتماد بيطلب كود", "العمليات الحساسة (الاعتماد والإلغاء وتأكيد الدفع والتصدير) محتاجة كود التحقق بخطوتين."),
        new("staff-06", Staff, Static, null, "غيّرت موبايلي، الكود؟", "أمان الحساب ← إعادة تعيين على موبايل جديد، بكود من التطبيق القديم أو كود استرداد."),
        new("staff-07", Staff, Static, null, "أدخل ببصمتي إزاي؟", "أمان الحساب ← ضيف مفتاح مرور."),
        new("staff-08", Staff, Static, null, "الفرق بين التعليق والإلغاء؟", "التعليق مؤقت وبيترفع بقرار موثّق، والإلغاء نهائي.", P.CertificatesRevoke),
        new("staff-09", Staff, Static, null, "أصحح شهادة صادرة", "تصحيح (v2) بنفس الرقم والـ QR، وبيروح للاعتماد.", P.CertificatesRevoke),
        new("staff-10", Staff, Static, null, "مسحت حاجة بالغلط", "سلة المحذوفات: استرجاع، والمسح النهائي بكود تأكيد.", P.RecycleBin),
        new("staff-11", Staff, Static, null, "ليه قسم مش ظاهر لي؟", "الأقسام حسب صلاحياتك، وصاحب صلاحية المستخدمين بيعدّلها."),
        new("staff-12", Staff, Static, null, "إزاي أأكد تحويل InstaPay؟", "مستني اعتمادك ← التحويلات: تأكيد بكود، أو رفض بسبب.", P.PaymentsConfirm),
        new("staff-13", Staff, Static, null, "إزاي أصدّر تقرير؟", "التقارير ← تصدير، والتصدير محتاج كود.", P.ReportsExport),
    ];
}
