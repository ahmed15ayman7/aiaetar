using System.Net;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Services.CertificatePdfService;

namespace Aiaetar.Services.Services.AssessmentService;

// The final internal audit report (form FAR-001), Arabic with English beneath, portrait A4. Before the last signature
// it prints with a draft mark, so a preview can't be handed over as the report.
public static class AssessmentReportHtmlBuilder
{
    private static readonly (string En, string Ar)[] Reservations =
    [
        ("This is an internal audit and quality assurance report, not an ISO certificate of conformity.", "التقرير تقرير مراجعة داخلية ومراقبة وتوكيد جودة، وليس شهادة مطابقة ISO."),
        ("It does not constitute institutional accreditation or an operating licence.", "لا يمثل التقرير اعتمادًا مؤسسيًا أو ترخيص تشغيل."),
        ("It does not replace technical test reports or the approvals of the competent authorities.", "لا يحل محل تقارير الاختبارات الفنية أو موافقات الجهات المختصة."),
        ("Signing the receipt does not entail any contractual responsibility outside each party's scope.", "لا يترتب على توقيع الاستلام قبول مسؤولية تعاقدية خارج نطاق كل طرف."),
        ("A nonconformity is finally classified only on a requirement and objective evidence.", "لا تصنف حالة عدم المطابقة نهائيًا إلا بناءً على متطلب ودليل موضوعي."),
        ("The final operation decision is issued by those with authority and the competent authorities.", "قرار التشغيل النهائي يصدر من أصحاب الصلاحية والجهات المختصة."),
    ];

    private static readonly (FindingClass Class, string Label, string En, string Ar)[] Classes =
    [
        (FindingClass.Major, "Major NCR", "Treat and verify before operation", "معالجة وتحقق قبل التشغيل"),
        (FindingClass.Minor, "Minor NCR", "Treat according to an approved plan", "معالجة وفق خطة معتمدة"),
        (FindingClass.Observation, "Observation", "Specific follow-up", "متابعة محددة"),
        (FindingClass.Opportunity, "OFI", "Include in the improvement plan", "إدراجها في خطة التحسين"),
    ];

    public static string Build(FacilityAssessment assessment, IReadOnlyDictionary<Guid, string> names, DateOnly today)
    {
        var score = AssessmentScoring.Calculate(assessment.Items);
        var answers = assessment.Items.ToDictionary(i => i.Position);
        var plan = assessment.Plan.ToDictionary(p => p.Position);
        var approved = assessment.Status == AssessmentStatus.Approved;
        var (verdictAr, verdictEn, verdictClass) = Verdict(score);

        var facts = string.Concat(
            Fact("المنشأة", "Facility", assessment.Facility?.NameAr ?? assessment.Facility?.Name),
            Fact("كود التقرير", "Report code", $"{assessment.Number} · Rev.{assessment.Revision:00}"),
            Fact("نوع المراجعة", "Audit type", TypeName(assessment.Type)),
            Fact("مرحلة المشروع", "Project stage", assessment.Stage == ProjectStage.InOperation ? "تشغيل قائم · In operation" : "ما قبل التشغيل والتسليم · Pre-operation and handover"),
            Fact("تاريخ المراجعة", "Audit date", Day(assessment.AuditDate)),
            Fact("المراجع الأول", "Lead auditor", assessment.LeadAuditor),
            Fact("المالك", "Owner", assessment.Owner),
            Fact("المشغّل", "Operator", assessment.Operator),
            Fact("إدارة المرافق", "Facilities management", assessment.FacilitiesManager));

        var standards = string.Concat(AssessmentCatalog.Standards.Where(s => assessment.Standards.Contains(s.Code)).Select(s => $"<li>{E(s.NameAr)}</li>"));
        var areas = string.Join("، ", AssessmentCatalog.Areas.Where(a => !assessment.ExcludedAreas.ContainsKey(a.Code)).Select(a => E(a.NameAr)));
        var excluded = string.Concat(AssessmentCatalog.Areas.Where(a => assessment.ExcludedAreas.ContainsKey(a.Code))
            .Select(a => $"<li><b>{E(a.NameAr)}</b>: {E(assessment.ExcludedAreas[a.Code])}</li>"));

        var gates = string.Concat(AssessmentCatalog.Gates.Select((g, i) =>
            $"<tr><td class=\"mono\">G{g.Number}</td><td>{E(g.NameAr)}<small>{E(g.Name)}</small></td><td>{GateName(score.Gates[i])}</td></tr>"));

        var groups = string.Concat(AssessmentCatalog.Groups.Select((group, index) =>
        {
            var rows = string.Concat(AssessmentCatalog.Items.Where(i => i.Group == index).Select(i =>
            {
                var answer = answers.GetValueOrDefault(i.Position);
                return $"<tr><td class=\"mono\">{i.Position:000}</td><td>{E(i.TextAr)}{(i.Critical ? " <em>حرج</em>" : "")}<small>{E(i.Text)}</small></td>"
                    + $"<td>{E(AssessmentCatalog.PartyName(i.Party).NameAr)}</td><td>{ResultName(answer?.Result)}</td><td>{E(answer?.Note)}{(answer?.EvidenceFileId is null ? "" : "<small>دليل مرفق</small>")}</td></tr>";
            }));
            return $"<h3>{E(group.NameAr)} <span>{E(group.Name)}</span></h3><table class=\"items\"><thead><tr><th>رقم</th><th>البند</th><th>المسؤول</th><th>النتيجة</th><th>ملاحظات</th></tr></thead><tbody>{rows}</tbody></table>";
        }));

        var findings = assessment.Findings.Count == 0
            ? "<p>لم تُسجل حالات. No findings were recorded.</p>"
            : "<table><thead><tr><th>الرقم</th><th>البند</th><th>التصنيف</th><th>المتطلب والدليل</th><th>المسؤول</th><th>الموعد</th><th>الحالة</th></tr></thead><tbody>"
                + string.Concat(assessment.Findings.OrderBy(f => f.Class).ThenBy(f => f.CreatedAt).Select(f =>
                    $"<tr><td class=\"mono\">{E(f.Number)}</td><td class=\"mono\">{f.ItemPosition:000}</td><td>{Classes.First(c => c.Class == f.Class).Label}</td>"
                    + $"<td><b>{E(f.Requirement)}</b><br>{E(f.Evidence)}</td><td>{E(f.Responsible)}</td><td class=\"mono\">{(f.DueOn is { } due ? Day(due) : "-")}</td><td>{FindingName(f.Status)}</td></tr>"))
                + "</tbody></table>";
        var classes = string.Concat(Classes.Select(c => $"<tr><td>{c.Label}</td><td>{c.Ar}<small>{c.En}</small></td></tr>"));

        var actions = string.Concat(AssessmentCatalog.PlanActions.Select(a =>
        {
            var row = plan.GetValueOrDefault(a.Position);
            return $"<tr><td class=\"mono\">{a.Position}</td><td>{E(a.TextAr)}<small>{E(a.Text)}</small></td><td>{E(row?.Responsible ?? a.ResponsibleAr)}</td>"
                + $"<td class=\"mono\">{(row?.DueOn is { } due ? Day(due) : "-")}</td><td>{(a.Critical ? "حرج" : "مرتفع")}</td></tr>";
        }));

        var followUps = string.Concat(assessment.FollowUps.OrderBy(f => f.DueOn).Select(f =>
            $"<tr><td class=\"mono\">{Day(f.DueOn)}</td><td>{FollowUpName(f.Kind)}</td><td>{E(f.Note)}</td><td>{(f.DoneAt is null ? "قادم" : "تم")}</td></tr>"));

        string Signature(string roleAr, string roleEn, Guid? userId, DateTime? at) =>
            $"<div class=\"sig\"><b>{roleAr}</b><small>{roleEn}</small><p>{E(userId is { } id ? names.GetValueOrDefault(id) : null)}</p><span class=\"mono\">{(at is { } signed ? Day(DateOnly.FromDateTime(Helper.CairoTime.FromUtc(signed))) : "")}</span></div>";
        var receipts = string.Concat(new[] { ("المالك", assessment.Owner), ("المشغّل", assessment.Operator), ("إدارة المرافق", assessment.FacilitiesManager) }
            .Where(p => p.Item2 is not null)
            .Select(p => $"<div class=\"sig\"><b>استلام نتائج المراجعة</b><small>{p.Item1} · {E(p.Item2)}</small><p>&nbsp;</p><span>الاسم والتوقيع والتاريخ</span></div>"));

        return $$"""
            <!doctype html>
            <html lang="ar" dir="rtl">
            <head>
            <meta charset="utf-8">
            <title>{{E(assessment.Number)}}</title>
            <style>
            {{Styles}}
            </style>
            </head>
            <body>
            {{(approved ? "" : "<div class=\"draft\">مسودة · DRAFT</div>")}}
            <header><img src="{{CertificateAssets.Seal.Value}}" alt=""><div><b>{{E(CertificateHtmlBuilder.InstituteNameAr)}}</b><span>{{E(CertificateHtmlBuilder.InstituteNameEn)}}</span></div></header>
            <h1>تقرير المراجعة الداخلية ومراقبة وتوكيد جودة نظم الإدارة المتكاملة<span>Internal IMS Audit &amp; Quality Monitoring and Assurance Report</span></h1>
            <div class="facts">{{facts}}</div>

            <div class="verdict {{verdictClass}}"><b>{{verdictAr}}</b><small>{{verdictEn}}</small></div>
            <div class="counts">
              <div><b>{{score.Met}}</b>مستوفٍ<small>Met</small></div>
              <div><b>{{score.Partial}}</b>جزئي<small>Partial</small></div>
              <div><b>{{score.Unmet}}</b>غير مستوفٍ<small>Not met</small></div>
              <div><b>{{score.NotApplicable}}</b>لا ينطبق<small>Not applicable</small></div>
              <div><b>{{score.Unreviewed}}</b>لم يُراجع<small>Not reviewed</small></div>
            </div>

            <h2>نطاق المراجعة ومعاييرها<span>Scope and standards</span></h2>
            <p>{{areas}}.</p>
            {{(excluded.Length == 0 ? "" : $"<p><b>خارج النطاق:</b></p><ul>{excluded}</ul>")}}
            {{(standards.Length == 0 ? "" : $"<ul>{standards}</ul>")}}

            <h2>بوابات الجاهزية السبع<span>The seven readiness gates</span></h2>
            <table><thead><tr><th>البوابة</th><th>الاسم</th><th>الحالة</th></tr></thead><tbody>{{gates}}</tbody></table>

            <h2>نتائج بنود التحقق<span>Verification items</span></h2>
            {{groups}}

            <h2>سجل حالات عدم المطابقة<span>Nonconformity register</span></h2>
            {{findings}}
            <h3>تصنيف الحالات <span>Classification</span></h3>
            <table><tbody>{{classes}}</tbody></table>

            <h2>خطة الإجراءات التصحيحية والتحسين<span>Corrective action and improvement plan</span></h2>
            <table><thead><tr><th>م</th><th>الإجراء المطلوب</th><th>المسؤول</th><th>الموعد</th><th>الأولوية</th></tr></thead><tbody>{{actions}}</tbody></table>

            {{(followUps.Length == 0 ? "" : $"<h2>المتابعة بعد المراجعة<span>Post-audit follow-up</span></h2><table><thead><tr><th>التاريخ</th><th>النوع</th><th>ملاحظات</th><th>الحالة</th></tr></thead><tbody>{followUps}</tbody></table>")}}

            {{(assessment.Conclusion is null ? "" : $"<h2>الخلاصة المهنية<span>Professional conclusion</span></h2><p>{E(assessment.Conclusion).Replace("\n", "<br>")}</p>")}}

            <h2>اعتماد التقرير<span>Report approval</span></h2>
            <div class="signatures">
              {{Signature("المراجع الأول", "Lead auditor", assessment.SubmittedById, assessment.SubmittedAt)}}
              {{Signature("مراقب الجودة", "Quality control", assessment.ReviewedById, assessment.ReviewedAt)}}
              {{Signature("المدير التنفيذي", "Executive director", assessment.ApprovedById, assessment.ApprovedAt)}}
              {{receipts}}
            </div>

            <h2>تحفظات مهنية<span>Professional reservations</span></h2>
            <ol>{{string.Concat(Reservations.Select(r => $"<li>{r.Ar}<small>{r.En}</small></li>"))}}</ol>
            <p class="mono">{{E(assessment.Number)}} · {{Day(today)}} · AIAETAR</p>
            </body>
            </html>
            """;
    }

    // The look both assessment documents share (this report and MeasurementReportHtmlBuilder).
    internal static string Styles => $$"""
            {{CertificateAssets.FontFaces.Value}}
            @page { size: A4 portrait; margin: 14mm 12mm; }
            :root { --navy:#0c2c59; --gold:#b98251; --ink:#14233a; --muted:#5a6470; --red:#a32626; --green:#1d6b45; --amber:#8a5a10; }
            * { box-sizing: border-box; }
            body { font-family: 'Cairo', sans-serif; color: var(--ink); margin: 0; font-size: 9.5pt; line-height: 1.55; }
            header { display: flex; align-items: center; gap: 5mm; border-bottom: 1mm solid var(--navy); padding-bottom: 4mm; }
            header img { width: 20mm; }
            header b { font-size: 11pt; color: var(--navy); display: block; }
            header span { font-size: 8pt; color: var(--muted); }
            h1 { font-size: 15pt; color: var(--navy); margin: 6mm 0 4mm; line-height: 1.4; }
            h1 span, h2 span { display: block; font-size: 9pt; font-weight: 400; color: var(--muted); }
            h2 { font-size: 12.5pt; color: var(--navy); margin: 7mm 0 2mm; padding-bottom: 1mm; border-bottom: .4mm solid var(--gold); break-after: avoid; break-inside: avoid; }
            h3 { font-size: 10.5pt; margin: 4mm 0 1.5mm; break-after: avoid; }
            h3 span { font-weight: 400; font-size: 8.5pt; color: var(--muted); }
            small { display: block; font-size: 7.8pt; color: var(--muted); }
            table { width: 100%; border-collapse: collapse; font-size: 8.8pt; }
            thead { display: table-header-group; }
            tr { break-inside: avoid; }
            th { background: var(--navy); color: #fff; padding: 1.6mm 2mm; text-align: right; font-weight: 700; }
            td { border-bottom: .25mm solid #d8dbe0; padding: 1.5mm 2mm; vertical-align: top; }
            .items td:nth-child(1) { width: 12mm; } .items td:nth-child(3) { width: 24mm; } .items td:nth-child(4) { width: 24mm; } .items td:nth-child(5) { width: 42mm; }
            em { font-style: normal; color: var(--red); font-size: 7.8pt; font-weight: 700; }
            .mono { font-family: 'DejaVu Sans Mono', monospace; font-size: 8pt; direction: ltr; unicode-bidi: isolate; }
            .facts { display: grid; grid-template-columns: 1fr 1fr; gap: 0 6mm; }
            .facts div { display: grid; grid-template-columns: 32mm 1fr; border-bottom: .25mm solid #d8dbe0; padding: 1.4mm 0; }
            .facts b { color: var(--navy); }
            .verdict { padding: 4mm 5mm; border-inline-start: 1.6mm solid; margin: 5mm 0; break-inside: avoid; }
            .verdict b { font-size: 14pt; }
            .no { border-color: var(--red); background: #fbeeee; } .no b { color: var(--red); }
            .ok { border-color: var(--green); background: #ecf6f0; } .ok b { color: var(--green); }
            .part { border-color: var(--amber); background: #fbf4e6; } .part b { color: var(--amber); }
            .counts { display: grid; grid-template-columns: repeat(5, 1fr); gap: 3mm; text-align: center; }
            .counts div { border: .25mm solid #d8dbe0; padding: 2mm; }
            .counts b { display: block; font-size: 13pt; color: var(--navy); }
            ul, ol { margin: 1mm 0; padding-inline-start: 5mm; }
            .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm; margin-top: 6mm; }
            .sig { border-top: .4mm solid var(--ink); padding-top: 2mm; break-inside: avoid; min-height: 24mm; }
            .sig p { margin: 2mm 0 0; }
            .draft { position: fixed; top: 45%; left: 0; right: 0; text-align: center; font-size: 60pt; font-weight: 700; color: rgba(163, 38, 38, .1); transform: rotate(-24deg); }
            """;

    internal static string Fact(string ar, string en, string? value) =>
        $"<div><b>{ar}<small>{en}</small></b><span>{(string.IsNullOrWhiteSpace(value) ? "-" : E(value))}</span></div>";

    private static (string Ar, string En, string Class) Verdict(AssessmentScore score) => score.Verdict switch
    {
        AssessmentVerdict.NotReady => ("غير جاهز للتشغيل", $"Not ready for operation: {score.CriticalOpen} critical items not met", "no"),
        AssessmentVerdict.Incomplete => ("التقييم لم يكتمل", $"Assessment incomplete: {score.Unreviewed} items not reviewed", "part"),
        AssessmentVerdict.Conditional => ("تشغيل مشروط", "Conditional operation: critical items met, the rest under a plan", "part"),
        _ => ("جاهز للتشغيل", "Ready for operation: every item met and verified", "ok"),
    };

    private static string TypeName(AssessmentType type) => type switch
    {
        AssessmentType.PreOperationReadiness => "جاهزية قبل التشغيل · Pre-operation readiness",
        AssessmentType.FollowUp => "مراجعة متابعة · Follow-up audit",
        _ => "مراجعة داخلية متكاملة · Integrated internal audit",
    };

    internal static string GateName(GateState state) => state switch
    {
        GateState.Passed => "مستوفاة · Passed",
        GateState.Blocked => "<em>موقوفة ببند حرج · Blocked</em>",
        GateState.InProgress => "جارية · In progress",
        _ => "لم تبدأ · Not started",
    };

    internal static string ResultName(ItemResult? result) => result switch
    {
        ItemResult.Met => "مستوفٍ",
        ItemResult.Partial => "جزئي",
        ItemResult.Unmet => "<em>غير مستوفٍ</em>",
        ItemResult.NotApplicable => "لا ينطبق",
        _ => "لم يُراجع",
    };

    private static string FindingName(FindingStatus status) => status switch
    {
        FindingStatus.Open => "مفتوحة",
        FindingStatus.AwaitingVerification => "بانتظار التحقق",
        _ => "مغلقة",
    };

    private static string FollowUpName(FollowUpKind kind) => kind switch
    {
        FollowUpKind.RegisterUpdate => "تحديث سجل المخالفات",
        FollowUpKind.FieldVisit => "زيارة تحقق ميدانية",
        FollowUpKind.ReadinessMeeting => "اجتماع الجاهزية النهائي",
        _ => "مراجعة سنوية",
    };

    internal static string Day(DateOnly date) => date.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture);

    internal static string E(string? value) => WebUtility.HtmlEncode(value ?? string.Empty);
}
