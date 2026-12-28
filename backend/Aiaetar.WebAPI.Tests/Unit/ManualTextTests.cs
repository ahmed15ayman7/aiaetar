using Aiaetar.Services.Services.ManualService;

namespace Aiaetar.WebAPI.Tests.Unit;

public class ManualTextTests
{
    [Fact]
    public void Extracted_arabic_loses_its_marks_and_gets_its_article_back()
    {
        // As pdftotext gives it: direction marks, misplaced vowel signs, and the lam-alef pair backwards.
        ManualText.Clean("\u202b     \u202a 5.2\u202cجهاز اإلنذار وُتبَّلغ غرفة األمن\u202c\n\n\n\nالصنف          الدرجة")
            .Should().Be("5.2 جهاز الإنذار وتبلغ غرفة الأمن\n\nالصنف   الدرجة");
    }

    [Theory]
    [InlineData("", true)]
    [InlineData("صفحة 12", true)]
    [InlineData("عند اكتشاف حريق يشغل جهاز الإنذار وتبلغ غرفة الأمن فورا", false)]
    [InlineData("\ue001\ue002\ue003\ue004 عند اكتشاف حريق يشغل جهاز الإنذار وتبلغ غرفة الأمن", true)]
    public void A_page_without_usable_text_is_read_from_its_picture(string text, bool picture) =>
        ManualText.NeedsPicture(text).Should().Be(picture);

    [Theory]
    [InlineData("مش موجود في الدليل.", "مش موجود في الدليل.", 0)]
    [InlineData("الرد.\n**SOURCES:**\n- 2 | «غرفة الأمن»", "الرد.", 1)]
    [InlineData("SOURCES\n2 | x", "", 1)]
    [InlineData("الرد.\nSOURCES\nnone", "الرد.", 0)]
    public void The_sources_are_split_from_the_answer(string reply, string answer, int sources)
    {
        var read = ManualText.ReadReply(reply, new Dictionary<int, string> { [2] = "تبلغ غرفة\nالأمن" });

        read.Reply.Should().Be(answer);
        read.Sources.Should().HaveCount(sources);
    }

    [Fact]
    public void A_quote_that_is_not_on_the_page_is_dropped()
    {
        ManualText.FindQuote("تبلغ غرفة\nالأمن (فورا)", "غرفة الأمن (فورا)").Should().Be("غرفة\nالأمن (فورا)");
        ManualText.FindQuote("تبلغ غرفة الأمن", "اتصل بالمطافي").Should().BeNull();
    }
}
