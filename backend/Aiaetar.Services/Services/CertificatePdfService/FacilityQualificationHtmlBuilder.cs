using System.Globalization;

using Aiaetar.Services.Helper;

using static Aiaetar.Services.Services.CertificatePdfService.AwardCertificateHtmlBuilder;

namespace Aiaetar.Services.Services.CertificatePdfService;

// The facility qualification certificate: the design approved on 2026-12-30, one A4 landscape page with a navy panel
// (marks, building, certificate data) beside the wording. Two templates share it, one per language; the Arabic page
// carries no English copy and the English page no Arabic. Sizes are the design's own: 1123 × 794 CSS pixels.
public static class FacilityQualificationHtmlBuilder
{
    public const string ArabicCode = "FQA";
    public const string EnglishCode = "FQE";

    public const string DisclaimerAr =
        "هذه شهادة إتمام تأهيل مؤسسي صادرة عن AIAETAR، وليست شهادة مطابقة ISO أو شهادة اعتماد أو تصديق مستقلة صادرة عن جهة منح شهادات.";
    public const string DisclaimerEn =
        "This is an institutional qualification completion certificate issued by AIAETAR and does not constitute an ISO certificate, accreditation, or independent attestation issued by a certification body.";

    // A badge and the golds taken from it, so changing the badge changes the page's lines and coloured text with it.
    // Ink and Deep are text colours: keep Ink at 4.5:1 and Deep (large text) at 3:1 or more on the paper.
    private sealed record Look(Lazy<string>? Badge, string Gold, string Ink, string Deep, string Light, string Pale, string Shine);

    private static readonly Look Plain = new(null, "#c4854a", "#8a5a2b", "#9a6c3a", "#ebd190", "#ead9b8", "#f5e6b8");
    private static readonly Look Iso50001 = new(CertificateAssets.Iso50001Badge, "#c6881b", "#8f5a00", "#ad6a11", "#f5c95c", "#f0d9a0", "#fbe6a2");

    public static string Build(CertificatePdfModel m, bool english, bool preview = false)
    {
        string T(string ar, string en) => english ? en : ar;

        // The model puts the only name a facility has in HolderNameAr when there is no Arabic one.
        var holder = english && !string.IsNullOrWhiteSpace(m.HolderName) ? m.HolderName : m.HolderNameAr;
        // The company leads and the facility is its project; a certificate drafted before the company field has the facility alone.
        var company = m.Values.GetValueOrDefault("company");
        var project = string.IsNullOrWhiteSpace(company) ? "" : $"<div class=\"project\">{T("مشروع", "Project:")} {E(holder)}</div>";
        var lead = string.IsNullOrWhiteSpace(company) ? holder : company;
        var holderSize = lead.Length switch { <= 30 => english ? 46 : project == "" ? 66 : 54, <= 48 => english ? 34 : 44, _ => 26 };
        var scope = Fill("{scope}", m.Values);
        var validity = m.ExpiresAt is { } expires ? Date(expires) : T("وفق سجل الشهادة", "Per Certificate Register");

        // shortcut: one building photo ships with the code and is matched by the facility's name; every other facility
        // gets the plain panel. Give Facility its own photo upload when a second one needs a picture.
        var building = $"{m.HolderName} {m.HolderNameAr}" is var names
            && (names.Contains("Residences Heliopolis", StringComparison.OrdinalIgnoreCase) || names.Contains("ريزيدنس هليوبوليس"))
            ? $"<img class=\"building\" src=\"{CertificateAssets.MarriottResidences.Value}\" alt=\"\"><div class=\"mask\"></div>"
            : $"<img class=\"mark\" src=\"{CertificateAssets.Seal.Value}\" alt=\"\">";

        // shortcut: ISO 50001 is the only standard with a badge. Add a look per standard here when another badge exists.
        var look = m.Values.GetValueOrDefault("standard")?.Contains("50001") == true ? Iso50001 : Plain;
        var badge = look.Badge is null ? "" : $"<img class=\"badge\" src=\"{look.Badge.Value}\" alt=\"\">";

        return $$"""
            <!doctype html>
            <html lang="{{T("ar", "en")}}" dir="{{T("rtl", "ltr")}}">
            <head>
            <meta charset="utf-8">
            <title>{{E(m.Serial)}}</title>
            <style>
            {{CertificateAssets.FontFaces.Value}}
            {{(english ? CertificateAssets.EnglishFontFaces.Value : "")}}
            @page { size: A4 landscape; margin: 0; }
            :root { --navy:#0c2c59; --deep:#06183a; --gold:{{look.Gold}}; --gold-ink:{{look.Ink}}; --gold-deep:{{look.Deep}}; --light:{{look.Light}}; --ink:#14233a; --muted:#5a6470; --paper:#fffdf8;
                    --display: {{T("'Amiri', serif", "'Marcellus', 'Amiri', serif")}}; }
            * { box-sizing: border-box; margin: 0; padding: 0; }
            html, body { width: 297mm; height: 210mm; }
            body { font-family: {{T("'Cairo', sans-serif", "'Open Sans', 'Cairo', sans-serif")}}; color: var(--ink); background: var(--paper); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .sheet { position: relative; width: 297mm; height: 210mm; overflow: hidden; background: var(--paper); }
            .panel { position: absolute; inset-block: 0; inset-inline-start: 0; width: 318px; background: linear-gradient(180deg, var(--deep), var(--navy) 45%, var(--deep)); overflow: hidden; }
            .panel .building { position: absolute; left: 0; bottom: 0; width: 318px; height: 650px; object-fit: cover; }
            .panel .mask { position: absolute; inset: 0; background: linear-gradient(180deg, #06183a 0, #06183a 146px, rgba(12,44,89,.55) 190px, rgba(12,44,89,0) 250px, rgba(12,44,89,0) 390px, rgba(12,44,89,.5) 500px, rgba(12,44,89,.8) 630px, rgba(6,24,58,.9) 794px); }
            .panel .mark { position: absolute; left: -71px; top: 170px; width: 460px; opacity: .1; }
            .marks { position: absolute; inset-inline: 0; top: 30px; height: 108px; display: flex; direction: ltr; align-items: center; justify-content: center; gap: 16px; }
            .marks .nqi { display: block; width: 152px; }
            .marks .ref { margin-top: 4px; font-size: 14px; font-weight: 700; line-height: 1.4; text-align: center; color: var(--light); }
            .marks .seal { width: 108px; height: 108px; }
            .data { position: absolute; inset-inline: 28px; top: 646px; display: grid; grid-template-columns: 1fr auto; gap: 14px 12px; }
            .data .wide { grid-column: 1 / -1; }
            .data i { display: block; font-style: normal; font-size: 12px; line-height: 1.5; color: var(--light); }
            .data b { display: block; font-size: 13px; line-height: 1.5; color: #fff; white-space: nowrap; }
            .rule { position: absolute; inset-block: 0; inset-inline-start: 318px; width: 5px; background: linear-gradient(180deg, var(--gold-deep), var(--light) 30%, var(--gold) 55%, {{look.Shine}} 80%, var(--gold-deep)); }
            .frame { position: absolute; inset-block: 20px; inset-inline: 343px 20px; border: 1px solid var(--gold); }
            .frame.in { inset-block: 26px; inset-inline: 349px 26px; border-color: {{look.Pale}}; }
            .watermark { position: absolute; inset-inline-start: 423px; top: 97px; width: 600px; height: 600px; opacity: .07; }
            .content { position: absolute; inset-block: 46px 40px; inset-inline: 385px 62px; display: flex; flex-direction: column; justify-content: space-between; text-align: center; }
            .institute { font-size: {{T("15px", "13px")}}; font-weight: 700; line-height: 1.5; color: var(--gold-ink); }
            h1 { font-family: var(--display); font-weight: {{T("700", "400")}}; font-size: {{T("58px", "32px")}}; line-height: {{T("1.2", "1.1")}}; color: var(--navy); text-wrap: balance; }
            .line { font-size: {{T("15.5px", "13.5px")}}; line-height: {{T("1.7", "1.55")}}; text-wrap: balance; }
            .holder { font-family: var(--display); font-weight: {{T("700", "400")}}; font-size: {{holderSize}}px; line-height: 1.25; color: var(--gold-deep); text-wrap: balance; }
            .project { margin-top: 2px; font-family: var(--display); font-weight: {{T("700", "400")}}; font-size: {{(holder.Length <= 48 ? T("32px", "25px") : "20px")}}; line-height: 1.35; color: var(--navy); text-wrap: balance; }
            .field { font-family: {{T("inherit", "var(--display)")}}; font-size: {{T("23px", "22px")}}; font-weight: {{T("700", "400")}}; line-height: 1.35; color: var(--navy); text-wrap: balance; }
            .standard { margin-top: 4px; font-size: {{T("15px", "13.5px")}}; font-weight: 700; line-height: 1.6; color: var(--gold-ink); }
            .scope { font-size: {{T("13px", "12px")}}; line-height: {{T("1.7", "1.5")}}; text-wrap: balance; color: var(--muted); }
            .scope b { color: var(--navy); }
            /* a value such as "ISO 50001:2018 – ..." starts with Latin letters, and would otherwise run left to right inside the Arabic line. */
            {{T(".content bdi { direction: rtl; }", "")}}
            /* two rows, so both signature lines stay level whatever is written above or under them. */
            .signs { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); grid-template-rows: 1fr auto; column-gap: 12px; }
            .signs .top { align-self: end; }
            .signs .mid { grid-area: 1 / 2 / 3 / 3; align-self: end; display: flex; gap: 8px; }
            .signs .badge { width: 104px; align-self: start; }
            .signs .who { font-size: {{T("16px", "14px")}}; font-weight: 700; line-height: 1.4; color: var(--navy); }
            .signs .role { font-size: 12px; font-weight: 400; line-height: 1.5; color: var(--muted); }
            .signs .cap { margin-top: 5px; padding-top: 5px; border-top: 1px solid var(--gold); font-size: {{T("12.5px", "10.5px")}}; font-weight: 700; line-height: 1.5; text-wrap: balance; color: var(--gold-ink); }
            .signs .num { font-size: 12.5px; font-weight: 700; line-height: 1.5; color: var(--navy); }
            .signs svg.qr { display: block; width: 104px; height: 104px; border: 1px solid var(--gold); }
            .signs .code { font-size: 9px; line-height: 1.4; letter-spacing: .04em; color: var(--muted); direction: ltr; margin-top: 3px; }
            .disclaimer { font-size: {{T("12px", "11px")}}; line-height: 1.5; text-wrap: balance; color: var(--muted); }
            .preview-mark { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 5; }
            .preview-mark span { transform: rotate(-24deg); font-family: 'Cairo', sans-serif; font-size: 64pt; font-weight: 700; color: rgba(12, 44, 89, .1); white-space: nowrap; }
            </style>
            </head>
            <body>
            <div class="sheet">
              <div class="panel">
                {{building}}
                <div class="marks"><div><img class="nqi" src="{{CertificateAssets.NqiEosCard.Value}}" alt="NQI · EOS"><div class="ref">{{ReportTemplate.Reference}}</div></div><img class="seal" src="{{CertificateAssets.Seal.Value}}" alt="AIAETAR"></div>
                <div class="data">
                  <div class="wide"><i>{{T("رقم الشهادة", "Certificate No.")}}</i><b><bdi>{{E(m.Serial)}}</bdi></b></div>
                  <div><i>{{T("الصلاحية", "Validity")}}</i><b><bdi>{{validity}}</bdi></b></div>
                  <div><i>{{T("تاريخ الإصدار", "Issue Date")}}</i><b><bdi>{{Date(m.IssuedAt)}}</bdi></b></div>
                </div>
              </div>
              <div class="rule"></div>
              <div class="frame"></div>
              <div class="frame in"></div>
              <img class="watermark" src="{{CertificateAssets.Seal.Value}}" alt="">
              <div class="content">
                <div class="institute">{{T(E(m.InstituteNameAr), E(HeaderEn))}}</div>
                <h1>{{E(T(m.TemplateNameAr, m.TemplateName))}}</h1>
                <div class="line">{{E(m.Intro)}}</div>
                <div><div class="holder">{{E(lead)}}</div>{{project}}</div>
                <div class="line">{{E(m.Lead)}}</div>
                <div>
                  <div class="field">{{Fill(m.Subject, m.Values)}}</div>
                  <div class="standard">{{Fill(m.Tail, m.Values)}}</div>
                </div>
                <div class="scope"><b>{{T("نطاق التأهيل:", "Scope of qualification:")}}</b> {{scope}}</div>
                <div class="signs">
                  <div class="top who">{{Fill("{reviewer}", m.Values)}}</div>
                  <div class="mid"><div>{{CertificateQrSvg.Build(m.VerifyUrl, CertificateAssets.Seal.Value)}}<div class="code">{{E(CertificateQrSvg.CodeOf(m.VerifyUrl))}}</div></div>{{badge}}</div>
                  <div></div>
                  <div class="cap">
                    <div class="role">{{Fill("{reviewerTitle}", m.Values)}}</div>
                    <div class="num">{{(m.Values.ContainsKey("reviewerLicense") ? Fill("{reviewerLicense}", m.Values) : "")}}</div>
                  </div>
                  <div class="cap">{{T(E(m.InstituteNameAr), E(HeaderEn))}}<div class="num">{{ReportTemplate.Reference}}</div></div>
                </div>
                <div class="disclaimer">{{T(DisclaimerAr, DisclaimerEn)}}</div>
              </div>
              {{(preview ? "<div class=\"preview-mark\"><span>" + T("نسخة عرض", "PREVIEW") + "</span></div>" : "")}}
            </div>
            </body>
            </html>
            """;
    }

    private static string Date(DateTime utc) => CairoTime.FromUtc(utc).ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);
}
