using System.Net;
using System.Text.RegularExpressions;

using Aiaetar.Services.Helper;

namespace Aiaetar.Services.Services.CertificatePdfService;

// The award certificate (AWD): the design he approved on 2026-12-08, one A4 landscape page.
// Layout is this file; the words are the template row's (Intro = the Arabic body, Lead = the English body,
// Subject = the tier chip), and the holder, serial, date and QR come from the certificate like any other template.
// Deliberately separate from CertificateHtmlBuilder: the training certificate's page is not touched by this one.
public static partial class AwardCertificateHtmlBuilder
{
    // The award's type code is QLE, so its serial can read AIAETAR-QLE-2026-0001 like his own document.
    public const string TemplateCode = "QLE";

    public const string HeaderAr = "المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية (AIAETAR)";
    public const string HeaderEn = "American Institute for Applied Education for Tourism & Administrative Research";
    public const string AccreditationAr =
        "جهة تأهيل وتدريب معتمدة من المعهد القومي للجودة (NQI) والهيئة المصرية العامة للمواصفات والجودة (EOS)";

    // The card's opening line: the same on every award, so it is layout, not template wording.
    public const string GrantedAr = "تُمنح هذه الشهادة بكل فخر وتقدير إلى";
    public const string GrantedEn = "Proudly Awarded To";

    // «يعتمد» alone on its line, the institute's name below it, no «من» between them.
    public const string ApprovalAr = "يعتمد";
    public const string ApprovalInstituteAr = "المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية";
    public const string ApprovalEn1 = "Approved by the American Institute for Applied Education";
    public const string ApprovalEn2 = "for Tourism &amp; Administrative Research";

    // Wording of his own document (2026-12-08), not the training certificate's disclaimer.
    public const string Disclaimer =
        "إيضاح تنظيمي: المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية (AIAETAR) جهة تأهيل وتدريب معتمدة من المعهد القومي للجودة (NQI) والهيئة المصرية العامة للمواصفات والجودة (EOS). تُمنح هذه الشهادة تقديرًا للمبادرات والممارسات الموثقة في نشر ثقافة الجودة والتميز المؤسسي، ولا تُعد بديلًا عن شهادة مطابقة مواصفات قياسية (ISO) صادرة عن جهة منح معتمدة طرفًا ثالثًا.";

    public static string Build(CertificatePdfModel m, bool preview = false)
    {
        var qr = CertificateQrSvg.Build(m.VerifyUrl, CertificateAssets.Seal.Value);
        var verifyCode = CertificateQrSvg.CodeOf(m.VerifyUrl);
        var org = m.Values.TryGetValue("org", out var o) && !string.IsNullOrWhiteSpace(o) ? o : null;

        return $$"""
            <!doctype html>
            <html lang="ar" dir="rtl">
            <head>
            <meta charset="utf-8">
            <title>{{E(m.Serial)}}</title>
            <style>
            {{CertificateAssets.FontFaces.Value}}
            @page { size: A4 landscape; margin: 0; }
            :root { --navy:#0b1d3b; --frame:#091833; --gold:#d4af37; --gold-deep:#c59b27; --paper:#fffdf7; --ink:#303645; --muted:#5a6470; }
            * { box-sizing: border-box; margin: 0; padding: 0; }
            html, body { width: 297mm; height: 210mm; }
            body { font-family: 'Cairo', sans-serif; color: var(--ink); background: var(--paper); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .sheet { position: relative; width: 297mm; height: 210mm; background: var(--frame); overflow: hidden; }
            .band-gold { position: absolute; inset: 8mm; background: linear-gradient(180deg, var(--gold), var(--gold-deep)); }
            .paper { position: absolute; inset: 8.85mm; background: var(--paper); border: .2mm solid var(--navy); }
            .paper::before { content: ''; position: absolute; inset: -.85mm; border: .35mm solid var(--gold-deep); }
            .watermark { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: .045; }
            .watermark img { width: 150mm; }
            .seal { position: absolute; top: 10mm; right: 12mm; width: 22mm; height: 22mm; }
            .head { position: absolute; top: 12.5mm; left: 20mm; right: 20mm; text-align: center; }
            .head .ar { font-family: 'Amiri', serif; font-weight: 700; font-size: 14pt; color: var(--navy); line-height: 1.35; }
            .head .en { font-size: 10.5pt; font-weight: 700; color: var(--navy); letter-spacing: .05em; direction: ltr; margin-top: .4mm; }
            .head .acc { font-size: 7.5pt; color: var(--muted); margin-top: -1.5mm; }
            .title { position: absolute; top: 38.4mm; left: 20mm; right: 20mm; text-align: center; }
            .title h1 { font-family: 'Amiri', serif; font-weight: 700; font-size: 20pt; line-height: 1.3; color: var(--navy); }
            .title .en { font-size: 10pt; font-weight: 700; letter-spacing: .3em; text-transform: uppercase; color: var(--gold-deep); direction: ltr; margin-top: .2mm; }
            .chip { position: absolute; top: 53.6mm; left: 0; right: 0; text-align: center; }
            .chip span { display: inline-block; background: var(--navy); color: var(--gold); font-size: 10pt; font-weight: 700; padding: 1.4mm 6mm; border-radius: 1mm; }
            .card { position: absolute; top: 61.2mm; left: 21mm; width: 257.4mm; height: 41.5mm; padding: 7mm 6mm 4mm; text-align: center;
                    background: linear-gradient(180deg, #fefbf2, #faf6e9); border: .3mm solid #d9c48a; border-radius: 2mm; }
            .card .granted { font-size: 8.5pt; color: var(--muted); }
            .card .granted .en { direction: ltr; unicode-bidi: isolate; }
            .card .name { font-family: 'Amiri', serif; font-weight: 700; font-size: 20pt; color: var(--navy); line-height: 1.35; margin-top: .8mm; }
            .card .name-en { font-size: 16pt; font-weight: 700; color: var(--gold-deep); direction: ltr; }
            .card .org { font-size: 15.2pt; font-weight: 700; color: var(--navy); margin-top: .6mm; }
            .body-ar { position: absolute; top: 108mm; left: 26mm; right: 26mm; text-align: center; font-size: 11.4pt; line-height: 1.55; color: var(--ink); }
            .body-en { position: absolute; top: 121.6mm; left: 25.5mm; right: 25.5mm; text-align: center; font-size: 10.2pt; line-height: 1.45; color: var(--muted); font-style: italic; direction: ltr; }
            .approval { position: absolute; top: 162mm; left: 19mm; width: 90mm; text-align: center; }
            .approval .ar { font-size: 9pt; font-weight: 700; color: var(--navy); line-height: 1.3; }
            .approval .ar2 { font-size: 7.4pt; font-weight: 700; color: var(--navy); line-height: 1.35; }
            .approval .en { font-size: 6.9pt; color: var(--muted); direction: ltr; line-height: 1.35; margin-top: .4mm; }
            .qr-block { position: absolute; top: 147.9mm; left: 106mm; width: 27.66mm; text-align: center; }
            .qr-block svg.qr { display: block; width: 27.66mm; height: 27.66mm; }
            .qr-block .cap { display: block; font-size: 4.9pt; color: var(--muted); direction: ltr; letter-spacing: .04em; margin-top: 1.4mm; white-space: nowrap; }
            .marks { position: absolute; top: 146.3mm; left: 140.2mm; width: 31.2mm; height: 29.1mm; background: #fff; border: .2mm solid #e2e8f0;
                     border-radius: 2mm; display: flex; align-items: center; justify-content: center; }
            .marks img { width: 27mm; }
            .refs { position: absolute; top: 152.8mm; right: 20.2mm; text-align: right; font-size: 8.8pt; color: var(--ink); line-height: 1.55; }
            .refs b { color: var(--navy); }
            .refs .en { direction: ltr; unicode-bidi: isolate; }
            .disclaimer { position: absolute; top: 183.6mm; left: 24.4mm; width: 253.2mm; height: 8.5mm; background: #f1f5f9; border-left: 1.2mm solid #404d60;
                          padding: 1.3mm 2.5mm; font-size: 7pt; line-height: 1.45; color: #475569; text-align: justify; }
            .preview-mark { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 5; }
            .preview-mark span { transform: rotate(-24deg); font-size: 64pt; font-weight: 700; color: rgba(11, 29, 59, .08); letter-spacing: .05em; white-space: nowrap; }
            </style>
            </head>
            <body>
            <div class="sheet">
              <div class="band-gold"></div>
              <div class="paper"></div>
              <div class="watermark"><img src="{{CertificateAssets.Seal.Value}}" alt=""></div>
              <img class="seal" src="{{CertificateAssets.Seal.Value}}" alt="">
              <div class="head">
                <div class="ar">{{E(m.InstituteNameAr)}} (AIAETAR)</div>
                <div class="en">{{HeaderEn}}</div>
                <div class="acc">{{AccreditationAr}}</div>
              </div>
              <div class="title">
                <h1>{{E(m.TemplateNameAr)}}</h1>
                <div class="en">{{E(m.TemplateName)}}</div>
              </div>
              <div class="chip"><span>{{Fill(m.Subject, m.Values)}}</span></div>
              <div class="card">
                <div class="granted">{{GrantedAr}} <span class="en">{{GrantedEn}} /</span></div>
                <div class="name">{{E(m.HolderNameAr)}}</div>
                {{(string.IsNullOrWhiteSpace(m.HolderName) ? "" : $"<div class=\"name-en\">{E(m.HolderName)}</div>")}}
                {{(org is null ? "" : $"<div class=\"org\">{E(org)}</div>")}}
              </div>
              <div class="body-ar">{{Fill(m.Intro, m.Values)}}</div>
              <div class="body-en">{{Fill(m.Lead, m.Values)}}</div>
              <div class="approval">
                <div class="ar">{{ApprovalAr}}</div>
                <div class="ar2">{{ApprovalInstituteAr}}</div>
                <div class="en">{{ApprovalEn1}}<br>{{ApprovalEn2}}</div>
              </div>
              <div class="qr-block">{{qr}}<span class="cap">{{E(verifyCode)}}</span></div>
              <div class="marks"><img src="{{CertificateAssets.NqiEos.Value}}" alt="NQI · EOS"></div>
              <div class="refs">
                <div><b>تاريخ الإصدار</b> <span class="en">/ Issue Date:</span> {{ArabicMonth(m.IssuedAt)}}</div>
                <div><b>رقم المرجع</b> <span class="en">/ Serial Ref:</span> <span class="en">{{E(m.Serial)}}</span></div>
                <div><b>الموقع الرسمي</b> <span class="en">/ Website:</span> <span class="en">www.aiaetar.com</span></div>
              </div>
              <div class="disclaimer">{{Disclaimer}}</div>
              {{(preview ? "<div class=\"preview-mark\"><span>نسخة عرض · PREVIEW</span></div>" : "")}}
            </div>
            </body>
            </html>
            """;
    }

    // "ديسمبر 2026 / December 2026": the award prints the month and year, not the day.
    private static string ArabicMonth(DateTime date) =>
        $"{DateText.MonthYearAr(date)} / {date.ToString("MMMM yyyy", System.Globalization.CultureInfo.InvariantCulture)}";

    internal static string Fill(string? text, IReadOnlyDictionary<string, string> values) =>
        text is null ? string.Empty : PlaceholderPattern().Replace(E(text), match =>
            values.TryGetValue(match.Groups[1].Value, out var value) && !string.IsNullOrWhiteSpace(value)
                ? $"<bdi>{E(value)}</bdi>"
                : "—");

    internal static string E(string? value) => WebUtility.HtmlEncode(value ?? string.Empty);

    [GeneratedRegex(@"\{(\w+)\}")]
    private static partial Regex PlaceholderPattern();
}
