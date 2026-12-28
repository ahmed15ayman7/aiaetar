using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.Data.Enums;
using Aiaetar.Services.Services.AssistantService;
using Aiaetar.Services.Services.ManualService;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class FacilityManualTests
{
    private const string Fire = "5.2 حريق المطبخ\nعند اكتشاف حريق يشغل جهاز الإنذار وتبلغ غرفة\nالأمن ثم يغلق محبس الغاز الرئيسي قبل أي محاولة إطفاء.";
    private const string Meat = "7.4 حفظ لحوم المطبخ\nتحفظ لحوم مبردة بين صفر وأربع درجات مئوية وتسجل الدرجة مرتين يوميا في السجل.";

    private static object Ask(string text) => new { messages = new[] { new { role = "user", content = text } } };
    private static readonly Dictionary<string, string> NoFields = [];

    private static async Task<(HttpClient Client, string Token, string Manual)> StartAsync(ApiFactory factory)
    {
        var client = factory.CreateClient();
        var (token, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (_, list) = await client.SendAsync(HttpMethod.Get, "/api/v1/facilities", null, token);
        return (client, token, $"/api/v1/facilities/{list["data"]!["items"]![0]!["id"]!.GetValue<string>()}/manual");
    }

    private static Task<(HttpStatusCode Status, JsonNode Body)> UploadAsync(HttpClient client, string manual, string token, string name = "دليل.pdf") =>
        client.SendFormAsync(manual, NoFields, SampleFiles.Pdf, name, token);

    [Fact]
    public async Task An_uploaded_manual_is_read_and_answers_with_the_page_and_passage()
    {
        await using var factory = new ApiFactory();
        factory.ManualPdf.Result = new PdfPages([Fire, Meat]);
        var (client, token, manual) = await StartAsync(factory);

        var (uploaded, body) = await UploadAsync(client, manual, token);
        var (early, _) = await client.SendAsync(HttpMethod.Post, $"{manual}/chat", Ask("حريق؟"), token);
        await factory.ReadNextManualAsync();
        var (_, ready) = await client.SendAsync(HttpMethod.Get, manual, null, token);
        // The quote crosses a line break; page 9 does not exist, so it is not a source.
        factory.Chat.Reply = "شغّل الإنذار وبلّغ الأمن.\n\nSOURCES\n1 | وتبلغ غرفة الأمن ثم يغلق\n9 | حاجة تانية";
        var (status, answer) = await client.SendAsync(HttpMethod.Post, $"{manual}/chat", Ask("أعمل إيه لو حصل حريق؟"), token);
        var (_, page) = await client.SendAsync(HttpMethod.Get, $"{manual}/pages/1", null, token);

        uploaded.Should().Be(HttpStatusCode.Created);
        body["data"]!["incoming"]!["status"]!.GetValue<string>().Should().Be("Reading");
        early.Should().Be(HttpStatusCode.NotFound, "nothing answers before the manual is read");
        ready["data"]!["incoming"].Should().BeNull();
        ready["data"]!["current"]!["pageCount"]!.GetValue<int>().Should().Be(2);
        status.Should().Be(HttpStatusCode.OK);
        answer["data"]!["reply"]!.GetValue<string>().Should().Be("شغّل الإنذار وبلّغ الأمن.");
        var source = answer["data"]!["sources"]!.AsArray().Should().ContainSingle().Which!;
        source["page"]!.GetValue<int>().Should().Be(1);
        page["data"]!["text"]!.GetValue<string>().Should().Contain(source["quote"]!.GetValue<string>(), "the quote is the page's own wording");
        factory.Chat.Calls.Single().Messages[0].Content.Should().Contain("[page 1]").And.Contain("جهاز الإنذار");
    }

    [Fact]
    public async Task The_model_can_search_the_manual_again_in_other_words()
    {
        await using var factory = new ApiFactory();
        factory.ManualPdf.Result = new PdfPages([.. Enumerable.Range(1, 12).Select(_ => Fire), Meat]);
        var (client, token, manual) = await StartAsync(factory);
        await UploadAsync(client, manual, token);
        await factory.ReadNextManualAsync();
        factory.Chat.Script.Enqueue(new ChatReply(null, [new ToolCall("c1", "search_manual", """{"query":"لحوم مبردة"}"""), new ToolCall("c2", "search_manual", "not json")]));
        factory.Chat.Reply = "من صفر لأربعة.\nSOURCES\n13 | بين صفر وأربع درجات";

        var (_, answer) = await client.SendAsync(HttpMethod.Post, $"{manual}/chat", Ask("حريق؟"), token);

        factory.Chat.Calls[0].Messages[0].Content.Should().NotContain("[page 13]");
        factory.Chat.Calls[1].Messages.Where(m => m.Role == "tool").Select(m => m.Content!).Should().SatisfyRespectively(
            found => found.Should().Contain("[page 13]"), bad => bad.Should().Contain("give a query"));
        answer["data"]!["sources"]![0]!["page"]!.GetValue<int>().Should().Be(13, "a page found by a search is a source too");
    }

    [Fact]
    public async Task A_new_version_takes_over_only_once_it_is_read_and_the_old_file_goes()
    {
        await using var factory = new ApiFactory();
        factory.ManualPdf.Result = new PdfPages([Fire]);
        var (client, token, manual) = await StartAsync(factory);
        await UploadAsync(client, manual, token, "old.pdf");
        await factory.ReadNextManualAsync();
        var (_, before) = await client.SendAsync(HttpMethod.Get, manual, null, token);
        var oldFile = $"/api/v1/files/{before["data"]!["current"]!["fileId"]!.GetValue<string>()}";

        await UploadAsync(client, manual, token, "typo.pdf");
        var (_, during) = await UploadAsync(client, manual, token, "new.pdf");
        var opened = await client.GetRawAsync(oldFile, token);
        factory.ManualPdf.Result = new PdfPages([Meat, Fire]);
        await factory.ReadNextManualAsync();
        var (_, after) = await client.SendAsync(HttpMethod.Get, manual, null, token);

        during["data"]!["current"]!["fileName"]!.GetValue<string>().Should().Be("old.pdf");
        during["data"]!["incoming"]!["fileName"]!.GetValue<string>().Should().Be("new.pdf", "the upload before it was never read, so it gives way");
        opened.StatusCode.Should().Be(HttpStatusCode.OK);
        after["data"]!["current"]!["fileName"]!.GetValue<string>().Should().Be("new.pdf");
        after["data"]!["incoming"].Should().BeNull();
        (await client.GetRawAsync(oldFile, token)).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await factory.ReadNextManualAsync()).Should().BeFalse();
        factory.ReadRaw("SELECT COUNT(*) FROM FacilityManualPages").Should().Be("2");
    }

    [Fact]
    public async Task A_scanned_page_is_read_from_its_picture_and_an_unreadable_one_is_named()
    {
        await using var factory = new ApiFactory();
        factory.ManualPdf.Result = new PdfPages([Fire, "", ""]);
        var (client, token, manual) = await StartAsync(factory);
        await UploadAsync(client, manual, token);
        factory.Chat.Picture = new PictureText("", Readable: false);

        await factory.ReadNextManualAsync();
        var (_, body) = await client.SendAsync(HttpMethod.Get, manual, null, token);

        factory.Chat.PicturesRead.Should().Be(2, "a page with real text needs no picture");
        body["data"]!["current"]!["unreadablePages"]!.AsArray().Select(n => n!.GetValue<int>()).Should().Equal(2, 3);
    }

    [Fact]
    public async Task When_the_model_is_down_reading_waits_then_carries_on_or_gives_up()
    {
        await using var factory = new ApiFactory();
        factory.ManualPdf.Result = new PdfPages([Fire]);
        var (client, token, manual) = await StartAsync(factory);
        await UploadAsync(client, manual, token);
        factory.Chat.Embeds = false;

        (await factory.ReadNextManualAsync()).Should().BeTrue();
        (await factory.ReadNextManualAsync()).Should().BeFalse("it is left alone for a few minutes");
        for (var i = 1; i < ManualReadingService.MaxAttempts; i++)
        {
            factory.Clock.Now = DateTimeOffset.UtcNow.AddMinutes(4 * i);
            (await factory.ReadNextManualAsync()).Should().BeTrue();
        }

        factory.Clock.Now = null;
        var (_, failed) = await client.SendAsync(HttpMethod.Get, manual, null, token);
        failed["data"]!["incoming"]!["failure"]!.GetValue<string>().Should().Be("Unavailable");
    }

    [Theory]
    [InlineData(ManualFailure.Protected)]
    [InlineData(ManualFailure.Damaged)]
    public async Task A_file_that_cannot_be_opened_says_why(ManualFailure failure)
    {
        await using var factory = new ApiFactory();
        factory.ManualPdf.Result = new PdfPages([], failure);
        var (client, token, manual) = await StartAsync(factory);
        await UploadAsync(client, manual, token);

        await factory.ReadNextManualAsync();
        var (_, body) = await client.SendAsync(HttpMethod.Get, manual, null, token);

        body["data"]!["incoming"]!["status"]!.GetValue<string>().Should().Be("Failed");
        body["data"]!["incoming"]!["failure"]!.GetValue<string>().Should().Be(failure.ToString());
    }

    [Fact]
    public async Task Only_a_pdf_from_someone_who_manages_facilities_is_taken()
    {
        await using var factory = new ApiFactory();
        var (client, token, manual) = await StartAsync(factory);
        var (quality, _) = await client.LoginAsync("quality@dev.aiaetar.local");

        var (picture, pictureBody) = await client.SendFormAsync(manual, NoFields, SampleFiles.Png, "x.pdf", token);
        var (viewer, _) = await UploadAsync(client, manual, quality);
        var (reads, _) = await client.SendAsync(HttpMethod.Get, manual, null, quality);
        var (stranger, _) = await client.SendAsync(HttpMethod.Post, $"{manual}/chat", Ask("hi"));
        factory.Chat.IsConfigured = false;
        var (noKey, _) = await UploadAsync(client, manual, token);

        picture.Should().Be(HttpStatusCode.UnsupportedMediaType);
        pictureBody.ErrorCode().Should().Be("Files.PdfOnly");
        viewer.Should().Be(HttpStatusCode.Forbidden);
        reads.Should().Be(HttpStatusCode.OK);
        stranger.Should().Be(HttpStatusCode.Unauthorized);
        noKey.Should().Be(HttpStatusCode.ServiceUnavailable);
    }
}
