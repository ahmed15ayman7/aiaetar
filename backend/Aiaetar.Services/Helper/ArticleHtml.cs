using Ganss.Xss;

namespace Aiaetar.Services.Helper;

// Article bodies are authored HTML and the public site renders them. They are cleaned when written, to the same
// allow-list the admin applies when it renders: no scripts or event handlers, only the text styles the editor writes
// (colour, font, size, alignment), links only to http(s) and mailto,
// always opened without a referrer. The two lists are kept in step on purpose - the admin is not the only guard,
// because the public article page renders the stored body as it is.
public static class ArticleHtml
{
    // The admin's article editor sets these and nothing else; a url() inside any of them is refused below.
    private static readonly string[] CssProperties =
        ["color", "background-color", "font-size", "font-family", "font-weight", "font-style", "text-decoration", "text-decoration-line", "text-align"];

    // Declared after the lists it reads: static fields initialise in order.
    private static readonly HtmlSanitizer Sanitizer = Build();

    // The attributes each tag may carry. A tag not listed here keeps none of them.
    private static readonly Dictionary<string, string[]> AttributesByTag = new(StringComparer.OrdinalIgnoreCase)
    {
        ["a"] = ["href", "title", "rel", "target"],
        ["img"] = ["src", "alt", "width", "height"],
    };

    // Allowed on every tag.
    private static readonly string[] AttributesOnEveryTag = ["dir", "lang", "style"];


    // An image may only be fetched over http or https; a mailto image is not a thing.
    private static readonly string[] ImageSchemes = ["http", "https"];

    // These go with their contents rather than losing only their tag: a script's source code is not article text.
    // Every other element outside the list keeps its words.
    private static readonly string[] TagsWhoseContentGoes = ["script", "style", "textarea", "option"];

    public static string? Clean(string? html) => html is null ? null : Sanitizer.Sanitize(StripDroppedContent(html));

    private static HtmlSanitizer Build()
    {
        var s = new HtmlSanitizer();
        s.AllowedTags.Clear();
        foreach (var tag in new[] { "p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "h2", "h3", "h4", "blockquote", "a", "img", "figure", "figcaption", "hr", "span", "div" })
            s.AllowedTags.Add(tag);

        // The union of every tag's list; which tag may carry which is settled below, per element.
        s.AllowedAttributes.Clear();
        foreach (var attr in new[] { "href", "title", "rel", "target", "src", "alt", "width", "height", "dir", "lang", "style" })
            s.AllowedAttributes.Add(attr);

        s.AllowedSchemes.Clear();
        s.AllowedSchemes.Add("http");
        s.AllowedSchemes.Add("https");
        s.AllowedSchemes.Add("mailto");

        s.AllowedCssProperties.Clear();
        foreach (var property in CssProperties)
            s.AllowedCssProperties.Add(property);

        // A tag outside the list goes and its text stays: the article keeps its words, not the markup.
        s.KeepChildNodes = true;

        s.PostProcessNode += (_, e) =>
        {
            if (e.Node is not AngleSharp.Dom.IElement element)
                return;

            var tag = element.LocalName;
            var allowed = AttributesByTag.TryGetValue(tag, out var own) ? own : [];

            foreach (var attribute in element.Attributes.Select(a => a.Name).ToList())
            {
                if (allowed.Contains(attribute, StringComparer.OrdinalIgnoreCase)
                    || AttributesOnEveryTag.Contains(attribute, StringComparer.OrdinalIgnoreCase))
                    continue;
                element.RemoveAttribute(attribute);
            }

            // A colour or font never needs to fetch anything, so a style that names a URL goes whole.
            if (element.GetAttribute("style") is { } style
                && (style.Contains("url(", StringComparison.OrdinalIgnoreCase) || style.Contains("expression", StringComparison.OrdinalIgnoreCase)))
                element.RemoveAttribute("style");

            // No protocol-relative URL: //host/path would inherit whatever scheme the page was served over, and the
            // admin refuses it too, so a link has to name its scheme. A relative URL is still a relative URL.
            if (tag == "img")
            {
                if (element.GetAttribute("src") is { } src && RefusedImageSource(src))
                    element.RemoveAttribute("src");
            }
            else if (tag == "a")
            {
                if (element.GetAttribute("href") is { } href && href.StartsWith("//", StringComparison.Ordinal))
                    element.RemoveAttribute("href");
                element.SetAttribute("rel", "noopener noreferrer nofollow");
                element.SetAttribute("target", "_blank");
            }
        };

        return s;
    }

    // KeepChildNodes lifts a removed tag's text into its parent, which is what we want for an unknown element and not
    // what we want for a script. So the elements whose contents must not survive are taken out before the cleaning
    // starts, and only when there are any.
    private static string StripDroppedContent(string html)
    {
        var document = new AngleSharp.Html.Parser.HtmlParser().ParseDocument(html);
        var dropped = document.QuerySelectorAll(string.Join(",", TagsWhoseContentGoes)).ToList();
        if (dropped.Count == 0)
            return html;
        foreach (var element in dropped)
            element.Remove();
        return document.Body?.InnerHtml ?? string.Empty;
    }

    private static bool RefusedImageSource(string src) =>
        src.StartsWith("//", StringComparison.Ordinal)
        || (HasScheme(src) && !ImageSchemes.Any(scheme => src.StartsWith($"{scheme}:", StringComparison.OrdinalIgnoreCase)));

    // A URL names a scheme when it starts with "letter letter/digit/+/./- :", as in https: or mailto:.
    private static bool HasScheme(string url)
    {
        var colon = url.IndexOf(':');
        if (colon <= 0 || !char.IsAsciiLetter(url[0]))
            return false;
        for (var i = 0; i < colon; i++)
        {
            var c = url[i];
            if (!char.IsAsciiLetterOrDigit(c) && c != '+' && c != '-' && c != '.')
                return false;
        }
        return true;
    }
}
