using System.Net;
using System.Text.RegularExpressions;

using Aiaetar.Services.Helper;

namespace Aiaetar.Services.Services.CertificatePdfService;

// The certificate as one self-contained HTML page (A4 landscape), in the Design System's navy and gold.
// Wording comes from the template file; {placeholders} are filled from the version's snapshot and fields.
public static partial class CertificateHtmlBuilder
{
    public const string InstituteNameAr = "المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية";
    public const string InstituteNameEn = "American Institute of Applied Education for Tourism & Administrative Research (AIAETAR)";

    // Scope: on every certificate.
    public const string Disclaimer =
        "مستند تأهيل / تدريب صادر عن AIAETAR وفق نطاقه المبيّن، ولا يُعد اعتمادًا حكوميًا أو شهادة مطابقة ISO صادرة عن جهة منح شهادات معتمدة.";

    // preview: the verification page's image, marked "نسخة عرض" so it can't pass for the signed document.
    public static string Build(CertificatePdfModel m, bool preview = false)
    {
        // The Design System's QR, drawn inline: the same code the admin screen shows, with the seal centred.
        var qr = CertificateQrSvg.Build(m.VerifyUrl, CertificateAssets.Seal.Value);
        var verifyCode = CertificateQrSvg.CodeOf(m.VerifyUrl);

        return $$"""
            <!doctype html>
            <html lang="ar" dir="rtl">
            <head>
            <meta charset="utf-8">
            <title>{{E(m.Serial)}}</title>
            <style>
            {{CertificateAssets.FontFaces.Value}}
            @page { size: A4 landscape; margin: 0; }
            :root { --navy:#0c2c59; --navy-mid:#0f2852; --gold:#b98251; --gold-light:#ebd190; --ink:#14233a; --muted:#5a6470; --paper:#fdfaf3; }
            * { box-sizing: border-box; margin: 0; padding: 0; }
            html, body { width: 297mm; height: 210mm; }
            body { font-family: 'Cairo', sans-serif; color: var(--ink); background: var(--paper); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .sheet { position: relative; width: 297mm; height: 210mm; padding: 9mm; }
            .frame { position: absolute; inset: 7mm; border: 2.4mm solid var(--navy); }
            .frame::after { content: ''; position: absolute; inset: 1.6mm; border: 0.5mm solid var(--gold); }
            .watermark { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: .05; }
            .watermark img { width: 120mm; }
            .content { position: relative; height: 100%; display: flex; flex-direction: column; align-items: center; text-align: center; padding: 8mm 22mm 6mm; }
            .seal { width: 24mm; height: 24mm; }
            .institute { font-family: 'Amiri', serif; font-weight: 700; font-size: 13.5pt; color: var(--navy); margin-top: 1.5mm; }
            .institute-en { font-size: 8pt; letter-spacing: .28em; color: var(--gold); font-weight: 700; direction: ltr; }
            h1 { font-family: 'Amiri', serif; font-weight: 700; font-size: 30pt; line-height: 1.25; color: var(--navy); margin-top: 3.5mm; }
            .title-en { font-size: 9.5pt; letter-spacing: .22em; text-transform: uppercase; color: var(--gold); font-weight: 700; direction: ltr; }
            .rule { width: 60mm; height: .5mm; background: linear-gradient(90deg, transparent, var(--gold), transparent); margin: 3mm 0; }
            .intro, .lead, .tail { font-size: 12.5pt; line-height: 1.7; color: var(--ink); max-width: 210mm; }
            .holder { font-family: 'Amiri', serif; font-weight: 700; font-size: 27pt; color: var(--navy); line-height: 1.3; margin-top: 1mm; }
            .holder-en { font-size: 13pt; font-weight: 700; color: var(--muted); direction: ltr; margin-bottom: 2mm; }
            .subject { font-size: 16pt; font-weight: 700; color: var(--navy); line-height: 1.5; margin: 1mm 0; max-width: 220mm; }
            .bottom { margin-top: auto; width: 100%; display: grid; grid-template-columns: 1fr auto 1fr; align-items: end; gap: 10mm; }
            .sign { text-align: center; }
            .sign .role { font-size: 10pt; color: var(--muted); }
            .sign .line { width: 58mm; height: 14mm; border-bottom: .35mm solid var(--navy); margin: 0 auto 1.5mm; }
            .sign .name { font-size: 11pt; font-weight: 700; color: var(--navy); }
            .stamp { width: 26mm; height: 26mm; border-radius: 50%; border: .5mm dashed var(--gold); display: flex; align-items: center; justify-content: center; }
            .stamp img { width: 22mm; opacity: .9; }
            .verify { display: flex; align-items: center; gap: 3mm; justify-content: flex-start; direction: ltr; }
            .verify .qr-wrap { display: flex; flex-direction: column; align-items: center; gap: 1mm; }
            .verify svg.qr { display: block; width: 27.22mm; height: 27.22mm; }
            .verify .cap { font-size: 6.5pt; color: var(--muted); direction: ltr; letter-spacing: .04em; white-space: nowrap; }
            .verify .text { text-align: left; font-size: 8pt; color: var(--muted); line-height: 1.5; }
            .verify .text b { color: var(--navy); font-size: 9pt; }
            .meta { width: 100%; display: flex; justify-content: center; gap: 8mm; font-size: 9pt; color: var(--muted); margin-top: 3mm; }
            .meta b { color: var(--navy); }
            .serial { direction: ltr; unicode-bidi: isolate; letter-spacing: .04em; }
            .disclaimer { font-size: 7pt; color: var(--muted); margin-top: 1.8mm; max-width: 230mm; }
            .preview-mark { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 5; }
            .preview-mark span { transform: rotate(-24deg); font-size: 64pt; font-weight: 700; color: rgba(12, 44, 89, .08); letter-spacing: .05em; white-space: nowrap; }
            </style>
            </head>
            <body>
            <div class="sheet">
              <div class="frame"></div>
              <div class="watermark"><img src="{{CertificateAssets.Seal.Value}}" alt=""></div>
              <div class="content">
                <img class="seal" src="{{CertificateAssets.Seal.Value}}" alt="">
                <div class="institute">{{m.InstituteNameAr}}</div>
                <div class="institute-en">AIAETAR</div>
                <h1>{{E(m.TemplateNameAr)}}</h1>
                <div class="title-en">{{E(m.TemplateName)}}</div>
                <div class="rule"></div>
                <p class="intro">{{Fill(m.Intro, m.Values)}}</p>
                <div class="holder">{{E(m.HolderNameAr)}}</div>
                <div class="holder-en">{{E(m.HolderName)}}</div>
                <p class="lead">{{Fill(m.Lead, m.Values)}}</p>
                <p class="subject">{{Fill(m.Subject, m.Values)}}</p>
                <p class="tail">{{Fill(m.Tail, m.Values)}}</p>
                <div class="bottom">
                  <div class="sign">
                    <div class="role">{{E(m.SignatoryTitle)}}</div>
                    <div class="line"></div>
                    <div class="name">{{E(m.SignatoryName)}}</div>
                  </div>
                  <div class="stamp"><img src="{{CertificateAssets.Seal.Value}}" alt="ختم المعهد"></div>
                  <div class="verify">
                    <div class="qr-wrap">{{qr}}<span class="cap">{{E(verifyCode)}}</span></div>
                    <div class="text"><b>Verify · تحقق</b><br>{{E(m.VerifyUrl)}}</div>
                  </div>
                </div>
                <div class="meta">
                  <span>رقم الشهادة: <b class="serial">{{E(m.Serial)}}</b></span>
                  <span>تاريخ الإصدار: <b>{{ArabicDate(m.IssuedAt)}}</b></span>
                  {{(m.ExpiresAt is { } expires ? $"<span>صالحة حتى: <b>{ArabicDate(expires)}</b></span>" : "")}}
                  {{(m.Version > 1 ? $"<span>إصدار <b>{m.Version}</b></span>" : "")}}
                </div>
                <p class="disclaimer">{{Disclaimer}}</p>
              </div>
              {{(preview ? "<div class=\"preview-mark\"><span>نسخة عرض · PREVIEW</span></div>" : "")}}
            </div>
            </body>
            </html>
            """;
    }

    // Values may be English inside Arabic text: each is isolated so the sentence keeps its direction.
    private static string Fill(string? text, IReadOnlyDictionary<string, string> values) =>
        text is null ? string.Empty : PlaceholderPattern().Replace(E(text), match =>
            values.TryGetValue(match.Groups[1].Value, out var value) && !string.IsNullOrWhiteSpace(value)
                ? $"<bdi>{E(value)}</bdi>"
                : "—");

    private static string ArabicDate(DateTime date) => DateText.Ar(date);

    private static string E(string? value) => WebUtility.HtmlEncode(value ?? string.Empty);

    [GeneratedRegex(@"\{(\w+)\}")]
    private static partial Regex PlaceholderPattern();
}
