using System.Net;

namespace Aiaetar.Services.Services.CertificatePdfService;

// CERT-F04: the printed approval minutes of a certificate batch. Portrait A4, the institute's wording, the batch's
// rows as they were issued, and the signature lines the paper copy is signed on.
public static class BatchMinutesHtmlBuilder
{
    public sealed record Row(int Number, string HolderNameAr, string HolderNameEn, string? Serial, string Status);

    public static string Build(BatchMinutesModel model)
    {
        var rows = string.Concat(model.Rows.Select(r => $$"""
            <tr>
              <td>{{r.Number}}</td>
              <td class="ar">{{E(r.HolderNameAr)}}</td>
              <td>{{E(r.HolderNameEn)}}</td>
              <td class="mono">{{E(r.Serial ?? "-")}}</td>
              <td>{{E(r.Status)}}</td>
            </tr>
            """));

        var cover = new ReportCover("محضر اعتماد · CERT-F04", "محضر اعتماد إصدار شهادات", "Certificate issuance approval minutes",
            model.BatchRef, model.IssuedOn, Issue: null, model.FacilityAr, model.Logos);
        return ReportTemplate.Build(cover, $$"""
            <div class="meta">
              <div><b>رقم الدفعة</b><span class="mono">{{E(model.BatchRef)}}</span></div>
              <div><b>تاريخ المحضر</b><span>{{model.IssuedOn.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture)}}</span></div>
              <div><b>القالب</b><span>{{E(model.TemplateNameAr)}}</span></div>
              <div><b>البرنامج / الدفعة</b><span>{{E(model.CohortText)}}</span></div>
              <div><b>جهّزه</b><span>{{E(model.PreparedBy)}}</span></div>
              <div><b>اعتمده</b><span>{{E(model.ApprovedBy)}}</span></div>
            </div>

            <table>
              <thead>
                <tr>
                  <th style="width:8mm">م</th>
                  <th>اسم الحاصل على الشهادة</th>
                  <th>Name</th>
                  <th style="width:34mm">رقم الشهادة</th>
                  <th style="width:22mm">الحالة</th>
                </tr>
              </thead>
              <tbody>{{rows}}</tbody>
            </table>

            <div class="totals">
              إجمالي الصفوف: {{model.TotalRows}} &middot; الصادر: {{model.SucceededRows}} &middot; المرفوض: {{model.FailedRows}}
            </div>

            <div class="note">
              يُعتمد بموجب هذا المحضر إصدار الشهادات المدرجة أعلاه بأرقامها الموضحة. الشهادات الصادرة مستندات تأهيل أو
              تدريب صادرة عن المعهد وفق نطاقها المبيّن، ولا تُعد اعتمادًا حكوميًا ولا شهادة مطابقة ISO صادرة عن جهة منح
              شهادات معتمدة. الصفوف المرفوضة لم تُصدر ولا تظهر في السجل.
            </div>

            <div class="signatures">
              <div class="sig"><b>مُعدّ الدفعة</b><span>{{E(model.PreparedBy)}}</span></div>
              <div class="sig"><b>المدير العام</b><span>د. فرحات &middot; Dr. Farhat</span></div>
              <div class="sig"><b>مسؤول الجودة</b><span>Quality Manager</span></div>
            </div>
            """, Styles);
    }

    private const string Styles = """
        .meta { display: grid; grid-template-columns: repeat(2, 1fr); gap: 2mm 8mm; font-size: 10pt; margin-bottom: 6mm; }
        .meta div { display: flex; gap: 2mm; }
        .meta b { color: var(--navy); min-width: 34mm; }
        .ar { font-weight: 700; }
        td.mono { text-align: left; }
        .totals { margin-top: 4mm; color: var(--muted); }
        .note { margin-top: 6mm; font-size: 8.5pt; line-height: 1.6; background: #e6edf6; color: var(--navy); padding: 3mm 4mm; break-inside: avoid; }
        .signatures { margin-top: 14mm; }
        .sig b { display: block; color: var(--navy); }
        """;

    private static string E(string? value) => WebUtility.HtmlEncode(value ?? string.Empty);
}

public sealed record BatchMinutesModel(
    string BatchRef,
    DateOnly IssuedOn,
    string TemplateNameAr,
    string CohortText,
    string PreparedBy,
    string ApprovedBy,
    int TotalRows,
    int SucceededRows,
    int FailedRows,
    string? FacilityAr,
    IReadOnlyList<string> Logos,
    IReadOnlyList<BatchMinutesHtmlBuilder.Row> Rows);
