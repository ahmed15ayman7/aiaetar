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

        return $$"""
            <!doctype html>
            <html lang="ar" dir="rtl">
            <head>
            <meta charset="utf-8">
            <title>CERT-F04</title>
            <style>
            {{CertificateAssets.FontFaces.Value}}
            @page { size: A4 portrait; margin: 14mm; }
            :root { --navy:#0c2c59; --gold:#b98251; --ink:#14233a; --muted:#5a6470; }
            * { box-sizing: border-box; }
            body { font-family: 'Cairo', sans-serif; color: var(--ink); margin: 0; }
            header { border-bottom: 1.2mm solid var(--navy); padding-bottom: 4mm; margin-bottom: 6mm; }
            .institute { font-size: 11pt; font-weight: 700; color: var(--navy); }
            .institute-en { font-size: 8pt; color: var(--muted); direction: ltr; text-align: left; margin-top: 1mm; }
            h1 { font-size: 17pt; color: var(--navy); margin: 6mm 0 2mm; }
            h1 span { display: block; font-size: 10pt; color: var(--muted); direction: ltr; text-align: left; font-weight: 400; }
            .meta { display: grid; grid-template-columns: repeat(2, 1fr); gap: 2mm 8mm; font-size: 10pt; margin-bottom: 6mm; }
            .meta div { display: flex; gap: 2mm; }
            .meta b { color: var(--navy); min-width: 34mm; }
            table { width: 100%; border-collapse: collapse; font-size: 9.5pt; }
            th { background: var(--navy); color: #fff; padding: 2.2mm; text-align: right; font-weight: 600; }
            td { border-bottom: .3mm solid #d8dbe0; padding: 2mm; }
            tr:nth-child(even) td { background: #f7f8fa; }
            .ar { font-weight: 600; }
            .mono { direction: ltr; text-align: left; font-family: 'DejaVu Sans Mono', monospace; font-size: 8.5pt; }
            .totals { margin-top: 4mm; font-size: 9.5pt; color: var(--muted); }
            .note { margin-top: 6mm; font-size: 8.5pt; color: var(--muted); line-height: 1.6; border-right: 1mm solid var(--gold); padding-right: 3mm; }
            .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm; margin-top: 14mm; }
            .sig { border-top: .4mm solid var(--ink); padding-top: 2mm; font-size: 9pt; }
            .sig b { display: block; color: var(--navy); }
            .sig span { color: var(--muted); font-size: 8.5pt; }
            footer { position: fixed; bottom: 6mm; left: 14mm; right: 14mm; font-size: 7.5pt; color: var(--muted); display: flex; justify-content: space-between; }
            </style>
            </head>
            <body>
            <header>
              <div class="institute">{{E(CertificateHtmlBuilder.InstituteNameAr)}}</div>
              <div class="institute-en">{{E(CertificateHtmlBuilder.InstituteNameEn)}}</div>
            </header>

            <h1>محضر اعتماد إصدار شهادات
              <span>Certificate issuance approval minutes &middot; CERT-F04</span>
            </h1>

            <div class="meta">
              <div><b>رقم الدفعة</b><span class="mono">{{E(model.BatchRef)}}</span></div>
              <div><b>تاريخ المحضر</b><span>{{E(model.IssuedOnText)}}</span></div>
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

            <footer>
              <span>CERT-F04 &middot; {{E(model.BatchRef)}}</span>
              <span>AIAETAR</span>
            </footer>
            </body>
            </html>
            """;
    }

    private static string E(string? value) => WebUtility.HtmlEncode(value ?? string.Empty);
}

public sealed record BatchMinutesModel(
    string BatchRef,
    string IssuedOnText,
    string TemplateNameAr,
    string CohortText,
    string PreparedBy,
    string ApprovedBy,
    int TotalRows,
    int SucceededRows,
    int FailedRows,
    IReadOnlyList<BatchMinutesHtmlBuilder.Row> Rows);
