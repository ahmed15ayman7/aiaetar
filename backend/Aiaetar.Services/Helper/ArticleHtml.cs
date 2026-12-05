using Ganss.Xss;

namespace Aiaetar.Services.Helper;

// Article bodies are authored HTML and the public site renders them. They are cleaned when written, to the same
// allow-list the admin applies when it renders: no scripts, event handlers or styles, links only to http(s) and mailto.
public static class ArticleHtml
{
    private static readonly HtmlSanitizer Sanitizer = Build();

    public static string? Clean(string? html) => html is null ? null : Sanitizer.Sanitize(html);

    private static HtmlSanitizer Build()
    {
        var s = new HtmlSanitizer();
        s.AllowedTags.Clear();
        foreach (var tag in new[] { "p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "h2", "h3", "h4", "blockquote", "a", "img", "figure", "figcaption", "hr", "span", "div" })
            s.AllowedTags.Add(tag);
        s.AllowedAttributes.Clear();
        foreach (var attr in new[] { "href", "title", "src", "alt", "width", "height", "dir", "lang" })
            s.AllowedAttributes.Add(attr);
        s.AllowedSchemes.Clear();
        s.AllowedSchemes.Add("http");
        s.AllowedSchemes.Add("https");
        s.AllowedSchemes.Add("mailto");
        s.AllowedCssProperties.Clear();
        s.PostProcessNode += (_, e) =>
        {
            if (e.Node is AngleSharp.Dom.IElement { LocalName: "a" } a)
            {
                a.SetAttribute("rel", "noopener noreferrer nofollow");
                a.SetAttribute("target", "_blank");
            }
        };
        return s;
    }
}
