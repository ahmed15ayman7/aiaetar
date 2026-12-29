using System.Globalization;
using System.Net;
using System.Text;

namespace Aiaetar.Services.Services.CertificatePdfService;

// Logos: data URIs of the facility's logo and then its holding's, whichever exist; none for an internal report.
public sealed record ReportCover(
    string KindAr,
    string TitleAr,
    string TitleEn,
    string Code,
    DateOnly Date,
    string? Issue,
    string? Facility,
    IReadOnlyList<string> Logos,
    bool Draft = false);

// The look every report the system prints shares with the institute's books: navy cover with the seal and the
// facility's logos, the same header and footer on every inner page, and the back cover. Portrait A4.
public static class ReportTemplate
{
    private const string Reference = "NQI TC 347/231";

    public static string Build(ReportCover cover, string body, string styles = "")
    {
        var status = cover.Draft ? "مسودة للمراجعة · DRAFT" : null;
        return $$"""
            <!doctype html>
            <html lang="ar" dir="rtl">
            <head>
            <meta charset="utf-8">
            <title>{{E(cover.Code)}}</title>
            <style>
            {{CertificateAssets.FontFaces.Value}}
            {{PageRules(cover)}}
            {{Styles}}
            {{styles}}
            </style>
            </head>
            <body>
            {{(cover.Draft ? "<div class=\"draft\">مسودة · DRAFT</div>" : "")}}
            <section class="sheet cover">
              {{CoverArt}}
              <img class="mark" src="{{CertificateAssets.NqiEosMark.Value}}" alt="NQI EOS"><b class="ref">{{Reference}}</b>
              <div class="shield">
                <img class="seal" src="{{CertificateAssets.Seal.Value}}" alt="">
                <b>{{E(CertificateHtmlBuilder.InstituteNameAr)}}</b><small>{{E(CertificateHtmlBuilder.InstituteNameEn)}}</small><i></i>
                {{(cover.Logos.Count == 0 ? "" : $"<div class=\"logos\">{string.Concat(cover.Logos.Select(l => $"<img src=\"{l}\" alt=\"\">"))}</div>")}}
                <b>{{E(cover.Facility)}}</b>
              </div>
              <div class="title"><b>{{E(cover.KindAr)}}</b><strong>{{E(cover.TitleAr)}}</strong><span>{{E(cover.TitleEn)}}</span><small>{{status}}</small></div>
              <div class="band">
                <div>كود الوثيقة<b>{{E(cover.Code)}}</b></div>
                <div>تاريخ الإصدار<b>{{cover.Date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}}</b></div>
                {{(cover.Issue is null ? "" : $"<div>آخر إصدار<b>{E(cover.Issue)}</b></div>")}}
                <div class="foot"><img src="{{CertificateAssets.NqiEosMark.Value}}" alt=""><b>{{Reference}}</b></div>
              </div>
            </section>
            <main>
            <h1>{{E(cover.TitleAr)}}<span>{{E(cover.TitleEn)}}</span></h1>
            {{body}}
            </main>
            <section class="sheet back">
              {{BackArt}}
              <div><img class="seal" src="{{CertificateAssets.Seal.Value}}" alt=""><b>{{E(CertificateHtmlBuilder.InstituteNameAr)}}</b><small>{{E(CertificateHtmlBuilder.InstituteNameEn)}}</small><span>{{E(cover.Code)}}</span><em>aiaetar.com</em></div>
              <img class="mark" src="{{CertificateAssets.NqiEosMark.Value}}" alt="">
            </section>
            </body>
            </html>
            """;
    }

    // Header and footer live in the page's margin boxes, so the browser repeats them on every inner page and counts.
    // The two top boxes overlap by .4mm: side by side they left a white hairline.
    private static string PageRules(ReportCover cover)
    {
        const string bar = "linear-gradient(#0c2c59 0 4mm, #b98a3e 4mm 5.2mm, transparent 5.2mm)";
        var strip = LogoStrip([CertificateAssets.NqiEosMark.Value, .. cover.Logos.Reverse()], out var width);
        var right = string.Join("  |  ", new[] { cover.Issue, cover.Code }.Where(x => x is not null));
        return $$"""
            @page {
              size: A4 portrait; margin: 34mm 16mm 19mm;
              @top-left-corner { content: ""; background: {{bar}}; }
              @top-right-corner { content: ""; background: {{bar}}; }
              @top-left { content: ""; margin-bottom: 4mm; width: {{width}}mm; border-bottom: .3mm solid #d9b978; background: url("{{strip}}") no-repeat left 10mm / {{width}}mm 14mm, {{bar}}; }
              @top-right {
                content: "{{Css(CertificateHtmlBuilder.InstituteNameAr)}}\A {{Css(CertificateHtmlBuilder.InstituteNameEn)}}"; white-space: pre-line; text-align: right; direction: rtl;
                width: {{178 - width}}.4mm; box-sizing: border-box; margin-bottom: 4mm; padding: 5mm 17mm 0 4mm; font: 700 6.8pt/1.5 'Cairo', sans-serif; color: #0c2c59; border-bottom: .3mm solid #d9b978;
                background: url("{{CertificateAssets.Seal.Value}}") no-repeat right 9.5mm / auto 15mm, {{bar}};
              }
              @bottom-right { content: counter(page) "   {{Css(cover.TitleAr)}}"; {{Footer}} }
              @bottom-left { content: "{{Css(right)}}"; direction: ltr; {{Footer}} }
            }
            @page sheet {
              margin: 0;
              @top-left-corner { content: none; } @top-right-corner { content: none; } @top-left { content: none; } @top-right { content: none; }
              @bottom-left { content: none; } @bottom-right { content: none; }
            }
            """;
    }

    private const string Footer = "vertical-align: top; margin-top: 4mm; padding-top: 2mm; border-top: .3mm solid #d9b978; font: 400 7pt 'Cairo', sans-serif; color: #5a6470; white-space: pre;";

    // One picture of the header's logos, left to right: a margin box takes a background, not elements.
    private static string LogoStrip(IReadOnlyList<string> logos, out int width)
    {
        const int slot = 21, gap = 5;
        width = logos.Count * (slot + gap) - gap;
        var images = string.Concat(logos.Select((logo, i) =>
            $"<image href=\"{logo}\" x=\"{i * (slot + gap)}\" y=\"0\" width=\"{slot}\" height=\"14\" preserveAspectRatio=\"{(i == 0 ? "xMinYMid" : "xMidYMid")} meet\"/>"));
        var svg = $"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 {width} 14\" width=\"{width}mm\" height=\"14mm\">{images}</svg>";
        return $"data:image/svg+xml;base64,{Convert.ToBase64String(Encoding.UTF8.GetBytes(svg))}";
    }

    private const string Gradients = """
        <defs><linearGradient id="n" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#143a73"/><stop offset=".55" stop-color="#0c2c59"/><stop offset="1" stop-color="#081f42"/></linearGradient>
        <linearGradient id="g" x2="1"><stop stop-color="#b07f33"/><stop offset=".3" stop-color="#d8b263"/><stop offset=".5" stop-color="#ecd08d"/><stop offset=".72" stop-color="#d2a851"/><stop offset="1" stop-color="#ab7a2f"/></linearGradient></defs>
        <rect width="1240" height="1754" fill="url(#n)"/><path d="M0 0H254V1754H0Z" fill="#fff" opacity=".025"/><path d="M986 0H1240V1754H986Z" fill="#000" opacity=".07"/>
        """;

    // The book cover's shield and gold band, on a 1240 × 1754 sheet.
    private const string CoverArt = $"""
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1240 1754">{Gradients}
        <path d="M253.9 -10H986.1V649.5C986.1 845.4 810.4 933.8 620 965.4C429.6 933.8 253.9 845.4 253.9 649.5Z" fill="url(#g)"/>
        <path d="M268.7 -10H971.3V649.5C971.3 834.4 802.7 917.9 620 947.7C437.3 917.9 268.7 834.4 268.7 649.5Z" fill="#0c2c59"/>
        <path d="M277.5 -10H962.5V649.5C962.5 827.8 798.1 908.3 620 937.1C441.9 908.3 277.5 827.8 277.5 649.5Z" fill="#fff"/>
        <rect y="1478" width="1240" height="276" fill="url(#g)"/><rect y="1470" width="1240" height="8" fill="#fff" opacity=".9"/></svg>
        """;

    private const string BackArt = $"""
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1240 1754">{Gradients}<rect y="1636" width="1240" height="118" fill="url(#g)"/><rect y="1628" width="1240" height="8" fill="#fff" opacity=".9"/></svg>
        """;

    private const string Styles = """
        :root { --navy:#0c2c59; --gold:#b98a3e; --ink:#14233a; --muted:#5a6470; --rule:#d8dbe0; --red:#a32626; --green:#1d6b45; --amber:#8a5a10; }
        * { box-sizing: border-box; }
        html, body { margin: 0; }
        body { font-family: 'Cairo', sans-serif; color: var(--ink); font-size: 9.5pt; line-height: 1.55; print-color-adjust: exact; }
        .sheet { page: sheet; position: relative; z-index: 1; width: 210mm; height: 297mm; overflow: hidden; text-align: center; color: #fff; }
        .sheet svg { position: absolute; inset: 0; width: 100%; height: 100%; }
        .sheet > :not(svg) { position: absolute; }
        .sheet b, .sheet strong, .sheet small, .sheet span, .sheet em, .sheet i { display: block; font-style: normal; }
        .cover .mark { left: 6mm; top: 9mm; width: 31mm; }
        .cover .ref { left: 6mm; top: 31.5mm; width: 31mm; font-size: 8.5pt; direction: ltr; }
        .shield { top: 10mm; left: 48mm; right: 48mm; color: var(--navy); font-size: 9.5pt; line-height: 1.4; }
        .shield .seal { height: 50mm; } .shield small { font-size: 6pt; color: var(--muted); }
        .shield i { width: 32mm; height: .7mm; margin: 3mm auto; background: linear-gradient(90deg, #b07f33, #ecd08d, #ab7a2f); }
        .logos { display: flex; justify-content: center; align-items: center; gap: 10mm; margin-bottom: 3mm; }
        .logos img { width: 34mm; height: 26mm; object-fit: contain; }
        .title { top: 176mm; left: 15mm; right: 15mm; }
        .title b { font-size: 13pt; color: #e3c27d; } .title strong { font-size: 23pt; line-height: 1.4; margin: 2mm 0; }
        .title span { font-size: 12pt; color: #ead9b3; direction: ltr; } .title small { font-size: 11pt; color: #fff; margin-top: 5mm; }
        .band { bottom: 0; left: 6mm; right: 12mm; height: 46mm; display: flex; align-items: center; justify-content: space-between; color: var(--navy); font-size: 9pt; }
        .band b { font-size: 9pt; direction: ltr; margin-top: 1mm; } .band .foot { width: 31mm; } .band .foot img { width: 100%; display: block; }
        .back > div { top: 60mm; left: 15mm; right: 15mm; } .back .seal { height: 60mm; margin-bottom: 6mm; }
        .back b { font-size: 12pt; } .back small { font-size: 8.5pt; color: #d5deea; } .back span { margin-top: 6mm; direction: ltr; } .back em { margin-top: 5mm; font-size: 12pt; color: #e3c27d; }
        .back .mark { left: 85mm; width: 40mm; bottom: 30mm; }
        main h1 { font-size: 16pt; background: var(--navy); color: #fff; margin: 0 0 4mm; padding: 4mm 5mm; border-bottom: 1.2mm solid var(--gold); line-height: 1.4; break-inside: avoid; }
        h1 span, h2 span { display: block; font-size: 9pt; font-weight: 400; } h1 span { color: #e3c27d; }
        h2 { font-size: 13pt; color: var(--navy); margin: 7mm 0 2mm; break-after: avoid; break-inside: avoid; } h2 span { color: var(--muted); }
        h3 { font-size: 10.5pt; color: #8a5a24; margin: 4mm 0 1.5mm; break-after: avoid; } h3 span { font-weight: 400; font-size: 8.5pt; color: var(--muted); }
        main small { display: block; font-size: 7.8pt; color: var(--muted); }
        table { width: 100%; border-collapse: collapse; font-size: 8.8pt; border-bottom: .5mm solid #b9c4d4; }
        thead { display: table-header-group; } tr { break-inside: avoid; }
        th { background: var(--navy); color: #fff; padding: 1.6mm 2mm; text-align: right; font-weight: 700; }
        td { border-bottom: .25mm solid var(--rule); padding: 1.5mm 2mm; vertical-align: top; }
        main em { font-style: normal; color: var(--red); font-size: 7.8pt; font-weight: 700; }
        .mono { font-family: 'DejaVu Sans Mono', monospace; font-size: 8pt; direction: ltr; unicode-bidi: isolate; }
        .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm; margin-top: 6mm; }
        .sig { border-top: .4mm solid var(--navy); padding-top: 2mm; break-inside: avoid; min-height: 24mm; }
        .sig p { margin: 2mm 0 0; }
        .draft { position: fixed; top: 45%; left: 0; right: 0; text-align: center; font-size: 60pt; font-weight: 700; color: rgba(163, 38, 38, .1); transform: rotate(-24deg); }
        """;

    private static string E(string? value) => WebUtility.HtmlEncode(value ?? string.Empty);

    // Text inside a CSS string that itself sits in a <style> element.
    private static string Css(string value) =>
        value.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("<", "\\3c ").ReplaceLineEndings(" ");
}
