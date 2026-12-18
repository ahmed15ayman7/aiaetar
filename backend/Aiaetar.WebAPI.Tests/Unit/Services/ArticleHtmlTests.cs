using Aiaetar.Services.Helper;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

// The public article page renders the stored body with no other guard, so this list is the last thing between an
// authored body and the page. These cases are the ones the admin's allow-list refuses.
public class ArticleHtmlTests
{
    [Fact]
    public void A_script_goes_and_the_text_around_it_stays()
    {
        var cleaned = ArticleHtml.Clean("<p>before</p><script>alert(1)</script><p>after</p>")!;

        cleaned.Should().NotContain("script");
        cleaned.Should().Contain("before").And.Contain("after");
    }

    [Fact]
    public void An_event_handler_and_a_class_are_removed()
    {
        var cleaned = ArticleHtml.Clean("<p onclick=\"steal()\" class=\"x\">text</p>")!;

        cleaned.Should().NotContain("onclick").And.NotContain("class");
        cleaned.Should().Contain("text");
    }

    [Fact]
    public void The_editor_text_styles_stay_and_any_other_style_goes()
    {
        var cleaned = ArticleHtml.Clean(
            "<p style=\"text-align:center;position:fixed\"><span style=\"color:rgb(200, 0, 0);font-size:24px;font-family:Tahoma\">t</span></p>")!;

        cleaned.Should().Contain("text-align: center").And.Contain("font-size: 24px").And.Contain("Tahoma").And.Contain("color");
        cleaned.Should().NotContain("position");
    }

    [Theory]
    [InlineData("<span style=\"background-color:url(https://evil.example/x)\">t</span>")]
    [InlineData("<span style=\"color:expression(alert(1))\">t</span>")]
    [InlineData("<span style=\"font-family:x;background:url(javascript:alert(1))\">t</span>")]
    public void A_style_that_fetches_or_runs_something_is_removed(string html)
    {
        var cleaned = ArticleHtml.Clean(html)!;

        cleaned.Should().NotContain("url(").And.NotContain("expression").And.NotContain("javascript");
        cleaned.Should().Contain("t");
    }

    [Fact]
    public void An_attribute_belongs_to_its_own_tag_only()
    {
        // href on a paragraph and alt on a link are both outside the per-tag list, even though both attributes are
        // allowed somewhere else.
        var cleaned = ArticleHtml.Clean("<p href=\"https://example.com\">t</p><a href=\"https://example.com\" alt=\"x\">l</a>")!;

        cleaned.Should().Contain("href=\"https://example.com\"");
        cleaned.Should().NotContain("alt");
        cleaned.Should().MatchRegex("<p>t</p>");
    }

    [Fact]
    public void A_tag_outside_the_list_goes_and_its_words_stay()
    {
        var cleaned = ArticleHtml.Clean("<section>kept words</section><p>also</p>")!;

        cleaned.Should().NotContain("section");
        cleaned.Should().Contain("kept words").And.Contain("also");
    }

    [Fact]
    public void A_link_opens_in_a_new_tab_without_a_referrer()
    {
        var cleaned = ArticleHtml.Clean("<a href=\"https://example.com\">l</a>")!;

        cleaned.Should().Contain("rel=\"noopener noreferrer nofollow\"");
        cleaned.Should().Contain("target=\"_blank\"");
    }

    [Fact]
    public void A_protocol_relative_link_or_image_is_refused()
    {
        var cleaned = ArticleHtml.Clean("<a href=\"//evil.example\">l</a><img src=\"//evil.example/p.png\" alt=\"a\" />")!;

        cleaned.Should().NotContain("//evil.example");
        cleaned.Should().Contain("alt=\"a\"");
    }

    [Fact]
    public void An_image_may_not_be_a_mailto_or_a_script_url()
    {
        var cleaned = ArticleHtml.Clean("<img src=\"mailto:x@example.com\" alt=\"a\" /><img src=\"javascript:alert(1)\" alt=\"b\" />")!;

        cleaned.Should().NotContain("mailto:");
        cleaned.Should().NotContain("javascript:");
        cleaned.Should().Contain("alt=\"a\"").And.Contain("alt=\"b\"");
    }

    [Fact]
    public void An_ordinary_article_survives_unchanged()
    {
        const string body = "<h2>Title</h2><p dir=\"rtl\">نص <strong>مهم</strong></p><ul><li>one</li></ul><img src=\"https://aiaetar.com/x.png\" alt=\"a\" width=\"600\" height=\"400\" />";

        var cleaned = ArticleHtml.Clean(body)!;

        cleaned.Should().Contain("<h2>Title</h2>");
        cleaned.Should().Contain("dir=\"rtl\"");
        cleaned.Should().Contain("<strong>مهم</strong>");
        cleaned.Should().Contain("src=\"https://aiaetar.com/x.png\"");
        cleaned.Should().Contain("width=\"600\"");
    }
}
