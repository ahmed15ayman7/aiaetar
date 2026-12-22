using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Services.CertificatePdfService;

using static Aiaetar.Services.Services.AssessmentService.AssessmentReportHtmlBuilder;

namespace Aiaetar.Services.Services.AssessmentService;

// Form MQ on paper, in Arabic with English beneath: the whole measurement for signature (a draft until it is closed),
// or one party's questions to hand over, with room for what hasn't been answered.
public static class MeasurementReportHtmlBuilder
{
    public static string Build(ReadinessMeasurement measurement, string? closedBy, DateOnly today, AssessmentCatalog.Party? only)
    {
        var assessment = measurement.Assessment!;
        var score = MeasurementScoring.Calculate(measurement.Answers);
        var answers = measurement.Answers.ToDictionary(a => a.Position);

        var facts = string.Concat(
            Fact("المنشأة", "Facility", assessment.Facility?.NameAr ?? assessment.Facility?.Name),
            Fact("كود القياس", "Measurement code", $"{measurement.Number} · Rev.{measurement.Revision:00}"),
            Fact("تقرير المراجعة", "Audit report", assessment.Number),
            Fact("المالك", "Owner", assessment.Owner),
            Fact("المشغّل", "Operator", assessment.Operator),
            Fact("إدارة المرافق", "Facilities management", assessment.FacilitiesManager));

        var questions = string.Concat(MeasurementCatalog.Parties.Where(p => only is null || p == only).Select(party =>
        {
            var name = AssessmentCatalog.PartyName(party);
            var rows = string.Concat(MeasurementCatalog.Questions.Where(q => q.Party == party).Select(q =>
            {
                var answer = answers.GetValueOrDefault(q.Position);
                return $"<tr><td class=\"mono\">{q.Code}</td><td>{E(q.TextAr)} {PriorityName(q.Priority)}<small>{E(q.Text)}</small></td>"
                    + $"<td>{E(q.EvidenceAr)}<small>{E(q.Evidence)}</small></td>"
                    + $"<td>{E(answer?.EvidenceReference)}{(answer?.EvidenceFileId is null ? "" : "<small>ملف مرفق</small>")}</td>"
                    + $"<td>{(answer?.Result is { } result ? ResultName(result) : "")}{Shortfall(answer)}</td></tr>";
            }));
            return $"<h3>{E(name.NameAr)} <span>{E(name.Name)}</span></h3><table class=\"questions\"><thead><tr><th>الكود</th><th>السؤال</th><th>الدليل المطلوب</th><th>مرجع الدليل</th><th>نتيجة مراقب الجودة</th></tr></thead><tbody>{rows}</tbody></table>";
        }));

        var signers = new[] { AssessmentCatalog.Party.Owner, AssessmentCatalog.Party.Operator, AssessmentCatalog.Party.Facilities }
            .Where(p => only is null or AssessmentCatalog.Party.All || p == only);
        var signatures = string.Concat(signers.Select(p =>
            $"<div class=\"sig\"><b>{E(AssessmentCatalog.PartyName(p).NameAr)}</b><small>{E(measurement.CompanyOf(p) ?? AssessmentCatalog.PartyName(p).Name)}</small><p>&nbsp;</p><span>الاسم والتوقيع والتاريخ</span></div>"));

        return $$"""
            <!doctype html>
            <html lang="ar" dir="rtl">
            <head>
            <meta charset="utf-8">
            <title>{{E(measurement.Number)}}</title>
            <style>
            {{Styles}}
            .questions { table-layout: fixed; } .questions td { overflow-wrap: anywhere; } .questions small { unicode-bidi: plaintext; text-align: right; } .together { break-inside: avoid; } .date { white-space: nowrap; }
            .questions th:nth-child(1) { width: 18mm; } .questions th:nth-child(3) { width: 40mm; } .questions th:nth-child(4) { width: 27mm; } .questions th:nth-child(5) { width: 36mm; }
            </style>
            </head>
            <body>
            {{(only is null && measurement.ClosedAt is null ? "<div class=\"draft\">مسودة · DRAFT</div>" : "")}}
            <header><img src="{{CertificateAssets.Seal.Value}}" alt=""><div><b>{{E(CertificateHtmlBuilder.InstituteNameAr)}}</b><span>{{E(CertificateHtmlBuilder.InstituteNameEn)}}</span></div></header>
            <h1>أسئلة القياس والتحقق من جاهزية نظام الإدارة المتكامل<span>Measurement and verification of the integrated management system's readiness</span></h1>
            <div class="facts">{{facts}}</div>
            {{(only is null ? Summary(score) : "")}}

            <h2>الأسئلة والأدلة<span>Questions and evidence</span></h2>
            {{questions}}

            <p>القرار النهائي يصدر من المالك والإدارة والجهات المختصة، كل في حدود صلاحيته، وهذا القياس لا يحل محل تقارير الاختبارات الفنية.<small>The final decision belongs to the owner, the management and the competent authorities, each within its authority. This measurement does not replace technical test reports.</small></p>

            <section class="together">
            <h2>{{(only is null ? "اعتماد القياس" : "استلام الأسئلة")}}<span>{{(only is null ? "Approval of the measurement" : "Receipt")}}</span></h2>
            <div class="signatures">
              {{(only is null ? $"<div class=\"sig\"><b>مراقب الجودة</b><small>Quality control</small><p>{E(closedBy)}</p><span class=\"mono\">{(measurement.ClosedAt is { } at ? Day(DateOnly.FromDateTime(Helper.CairoTime.FromUtc(at))) : "")}</span></div>" : "")}}
              {{signatures}}
            </div>
            </section>
            <p class="mono">{{E(measurement.Number)}} · {{Day(today)}} · AIAETAR</p>
            </body>
            </html>
            """;
    }

    private static string Summary(MeasurementScore score)
    {
        var (ar, en, style) = score.Verdict switch
        {
            MeasurementVerdict.NotAllowed => ("غير مسموح بالتشغيل", $"Operation not allowed: critical questions open: {score.CriticalOpen}", "no"),
            MeasurementVerdict.Incomplete => ("القياس لم يكتمل", $"Measurement incomplete: questions without a result: {score.Unanswered}", "part"),
            MeasurementVerdict.PlanMissing => ("خطة المعالجة ناقصة", $"Treatment plan incomplete: high priority questions without a responsible person or date: {score.HighWithoutPlan}", "part"),
            MeasurementVerdict.Conditional => ("تشغيل مشروط", "Conditional operation: critical questions closed, high priority ones under a plan", "part"),
            _ => ("مسموح بالتشغيل", "Operation allowed: every critical and high priority question is met", "ok"),
        };
        var parties = string.Concat(score.Parties.Select(p =>
        {
            var name = AssessmentCatalog.PartyName(p.Party);
            return $"<tr><td>{E(name.NameAr)}<small>{E(name.Name)}</small></td><td><bdi dir=\"ltr\">{p.Answered} / {p.Total}</bdi></td><td>{p.Percent}%</td><td><bdi dir=\"ltr\">{p.CriticalOpen} / {p.Critical}</bdi></td><td>{DecisionName(p.Decision)}</td></tr>";
        }));
        var gates = string.Concat(AssessmentCatalog.Gates.Select((g, i) =>
            $"<tr><td class=\"mono\">G{g.Number}</td><td>{E(g.NameAr)}<small>{E(g.Name)}</small></td><td>{GateName(score.Gates[i])}</td></tr>"));
        return $"""
            <div class="verdict {style}"><b>{ar}</b><small>{en}</small></div>
            <h2>ملخص القياس لكل مسؤول<span>Summary by responsible party</span></h2>
            <table><thead><tr><th>المسؤول</th><th>أُجيب</th><th>نسبة الاستيفاء</th><th>الحرج المفتوح</th><th>القرار</th></tr></thead><tbody>{parties}</tbody></table>
            <h2>بوابات الجاهزية السبع<span>The seven readiness gates</span></h2>
            <table><thead><tr><th>البوابة</th><th>الاسم</th><th>الحالة</th></tr></thead><tbody>{gates}</tbody></table>
            """;
    }

    private static string Shortfall(MeasurementAnswer? answer) => answer?.Result is null or ItemResult.Met
        ? ""
        : answer.Result is ItemResult.NotApplicable ? $"<small>{E(answer.Note)}</small>"
        : $"<small>{E(string.Join(" · ", new[] { answer.Note, answer.Responsible }.Where(x => x is not null)))}{(answer.DueOn is { } due ? $" <bdi class=\"date\">{Day(due)}</bdi>" : "")}</small>";

    private static string PriorityName(MeasurementPriority priority) => priority switch
    {
        MeasurementPriority.Critical => "<em>حرج</em>",
        MeasurementPriority.High => "(مرتفع)",
        _ => "(عادي)",
    };

    private static string DecisionName(PartyDecision decision) => decision switch
    {
        PartyDecision.NoGo => "<em>غير مسموح · No-Go</em>",
        PartyDecision.Go => "مسموح · Go",
        _ => "منتظر · Pending",
    };
}
