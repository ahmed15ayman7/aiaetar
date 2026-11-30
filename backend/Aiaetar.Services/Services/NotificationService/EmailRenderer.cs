using System.Net;
using System.Text;
using System.Text.RegularExpressions;

namespace Aiaetar.Services.Services.NotificationService;

// One email in both languages (scope: Arabic, then English below it; English first for someone who prefers it),
// in the institute's identity: the seal, navy and gold, one button. Table layout and inline styles, because that is
// what mail clients render reliably. Every value is HTML-escaped.
public static partial class EmailRenderer
{
    // The seal travels inside the message (Content-ID), so it shows without loading remote images.
    public const string LogoContentId = "aiaetar-seal";

    private const string Navy = "#0c2c59";
    private const string Gold = "#b98251";
    private const string Ink = "#14233a";
    private const string Muted = "#5a6470";
    private const string Paper = "#fdfaf3";

    public static RenderedEmail Render(EmailContent template, EmailValues values, bool englishFirst, string? buttonUrl, EmailFooter footer)
    {
        var subject = $"{Fill(template.SubjectAr, values, ar: true)} | {Fill(template.SubjectEn, values, ar: false)}";
        var arabic = new Section(true, template.BodyAr, template.ButtonAr);
        var english = new Section(false, template.BodyEn, template.ButtonEn);
        var sections = englishFirst ? new[] { english, arabic } : [arabic, english];

        var html = new StringBuilder();
        html.Append($"""
            <!doctype html>
            <html lang="{(englishFirst ? "en" : "ar")}">
            <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(subject)}</title></head>
            <body style="margin:0;padding:0;background:#eef1f5;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f5;padding:24px 12px;">
            <tr><td align="center">
            <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:{Paper};border-top:6px solid {Navy};border-bottom:3px solid {Gold};">
            <tr><td align="center" style="padding:24px 24px 8px;">
            <img src="cid:{LogoContentId}" width="72" height="72" alt="AIAETAR" style="display:block;border:0;">
            <div style="font-family:Tahoma,Arial,sans-serif;font-size:13px;letter-spacing:3px;color:{Gold};font-weight:bold;padding-top:8px;">AIAETAR</div>
            </td></tr>
            """);

        for (var i = 0; i < sections.Length; i++)
        {
            if (i > 0)
                html.Append($"""<tr><td style="padding:0 32px;"><div style="border-top:1px solid #e3dccb;"></div></td></tr>""");
            AppendSection(html, sections[i], values, buttonUrl);
        }

        var unsubscribe = footer.UnsubscribeUrl is null
            ? string.Empty
            : $"""<br><a href="{E(footer.UnsubscribeUrl)}" style="color:{Muted};">إيقاف هذه الرسائل · Unsubscribe</a>""";
        html.Append($"""
            <tr><td align="center" style="padding:16px 24px 24px;font-family:Tahoma,Arial,sans-serif;font-size:12px;color:{Muted};line-height:1.6;">
            AIAETAR · {E(footer.Address)} · <a href="mailto:{E(footer.ContactEmail)}" style="color:{Muted};">{E(footer.ContactEmail)}</a>{unsubscribe}
            </td></tr>
            </table>
            </td></tr>
            </table>
            </body>
            </html>
            """);

        return new RenderedEmail(subject, html.ToString(), RenderText(sections, values, buttonUrl, footer));
    }

    // Every {variable} used in a text, for validating an edited template.
    public static IEnumerable<string> VariablesIn(string? text) =>
        text is null ? [] : Placeholder().Matches(text).Select(m => m.Groups[1].Value);

    private static void AppendSection(StringBuilder html, Section section, EmailValues values, string? buttonUrl)
    {
        var dir = section.Arabic ? "rtl" : "ltr";
        var align = section.Arabic ? "right" : "left";
        var font = section.Arabic ? "Tahoma,'Segoe UI',Arial,sans-serif" : "'Segoe UI',Helvetica,Arial,sans-serif";
        var paragraphs = Paragraphs(section.Body)
            .Select(p => $"""<p style="margin:0 0 14px;">{string.Join("<br>", p.Split('\n').Select(line => FillHtml(line, values, section.Arabic)))}</p>""");

        html.Append($"""
            <tr><td dir="{dir}" align="{align}" style="padding:20px 32px 8px;font-family:{font};font-size:15px;line-height:1.75;color:{Ink};text-align:{align};">
            {string.Concat(paragraphs)}
            """);
        if (buttonUrl is not null && section.Button is not null)
        {
            html.Append($"""
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 14px;"><tr>
                <td style="background:{Navy};border-radius:6px;"><a href="{E(buttonUrl)}" style="display:inline-block;padding:12px 26px;font-family:{font};font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">{E(section.Button)}</a></td>
                </tr></table>
                """);
        }

        html.Append("</td></tr>");
    }

    private static string RenderText(IEnumerable<Section> sections, EmailValues values, string? buttonUrl, EmailFooter footer)
    {
        var text = new StringBuilder();
        foreach (var section in sections)
        {
            text.AppendLine(string.Join("\n\n", Paragraphs(section.Body).Select(p => Fill(p, values, section.Arabic, isolate: section.Arabic)))).AppendLine();
            if (buttonUrl is not null && section.Button is not null)
                text.AppendLine($"{section.Button}: {buttonUrl}").AppendLine();
            text.AppendLine("————").AppendLine();
        }

        text.Append($"AIAETAR · {footer.Address} · {footer.ContactEmail}");
        if (footer.UnsubscribeUrl is not null)
            text.Append($"\nإيقاف هذه الرسائل · Unsubscribe: {footer.UnsubscribeUrl}");
        return text.ToString();
    }

    // Inside Arabic text, a Latin value (a cohort code, an email, a reference) is isolated so it keeps its own order:
    // "PRG-DIP-001-2026-02" must not come out as "02-PRG-DIP-001-2026".
    private static string Fill(string text, EmailValues values, bool ar, bool isolate = false) =>
        Placeholder().Replace(text, m =>
        {
            var value = Value(values, m.Groups[1].Value, ar);
            return isolate && !HasArabic(value) ? $"\u2066{value}\u2069" : value; // LRI … PDI
        });

    private static string FillHtml(string text, EmailValues values, bool ar)
    {
        var html = new StringBuilder();
        var last = 0;
        foreach (Match match in Placeholder().Matches(text))
        {
            html.Append(E(text[last..match.Index]));
            var value = Value(values, match.Groups[1].Value, ar);
            html.Append(ar && !HasArabic(value) ? $"<span dir=\"ltr\">{E(value)}</span>" : E(value));
            last = match.Index + match.Length;
        }

        return html.Append(E(text[last..])).ToString();
    }

    private static string Value(EmailValues values, string key, bool ar) => values.TryGet(key, ar) is { Length: > 0 } value ? value : "—";

    private static bool HasArabic(string value) => value.Any(c => c is >= '\u0600' and <= '\u06FF');

    private static IEnumerable<string> Paragraphs(string body) =>
        body.Replace("\r\n", "\n").Split("\n\n", StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

    private static string E(string value) => WebUtility.HtmlEncode(value);

    [GeneratedRegex(@"\{(\w+)\}")]
    private static partial Regex Placeholder();

    private sealed record Section(bool Arabic, string Body, string? Button);
}

// What a template says, whether it comes from the database or the catalog.
public sealed record EmailContent(string SubjectAr, string SubjectEn, string BodyAr, string BodyEn, string? ButtonAr, string? ButtonEn);

public sealed record EmailFooter(string Address, string ContactEmail, string? UnsubscribeUrl);

public sealed record RenderedEmail(string Subject, string Html, string Text);

// Each variable's value in Arabic and English (names, program titles and dates differ; numbers don't).
public sealed class EmailValues
{
    private readonly Dictionary<string, (string Ar, string En)> _values = [];

    public EmailValues Set(string key, string? both) => Set(key, both, both);

    public EmailValues Set(string key, string? ar, string? en)
    {
        _values[key] = (ar ?? en ?? string.Empty, en ?? ar ?? string.Empty);
        return this;
    }

    public string? TryGet(string key, bool ar) => _values.TryGetValue(key, out var value) ? (ar ? value.Ar : value.En) : null;

    public string? Get(string key) => TryGet(key, ar: false);
}
