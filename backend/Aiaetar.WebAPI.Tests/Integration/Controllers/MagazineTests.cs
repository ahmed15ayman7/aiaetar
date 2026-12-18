using System.Net;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// R1b: the magazine. The issue is prepared in the dashboard and published on a Cairo schedule; reading it needs no
// account, and an article is only on the public site once it is published.
public class MagazineTests
{
    private const string Magazine = "/api/v1/magazine";
    private const string Public = "/api/v1/public/magazine";

    private static async Task<string> CategoryAsync(HttpClient client, string ceo, string name = "Tourism and hospitality")
    {
        var (_, category) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/categories", new { name, order = 1 }, ceo);
        return category["data"]!["id"]!.GetValue<string>();
    }

    // A cover or PDF uploaded the way the dashboard does it, before the issue that refers to it.
    private static async Task<Guid> UploadAsync(HttpClient client, string ceo, byte[] content, string name)
    {
        var (_, uploaded) = await client.SendFormAsync($"{Magazine}/files", new Dictionary<string, string>(), content, name, ceo);
        return Guid.Parse(uploaded["data"]!["id"]!.GetValue<string>());
    }

    private static async Task<string> DraftIssueAsync(HttpClient client, string ceo, int year, int month, int number, Guid? pdfFileId = null)
    {
        var (_, issue) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/issues", new
        {
            number,
            year,
            month,
            title = "Hospitality & Management Review",
            titleAr = "مجلة الضيافة والإدارة",
            coverTopic = "The year in hospitality",
            coverTopicAr = "عام في الضيافة",
            pdfFileId,
        }, ceo);
        return issue["data"]!["id"]!.GetValue<string>();
    }

    [Fact]
    public async Task An_issue_is_drafted_scheduled_and_published_and_the_public_page_finds_it_by_its_month()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await DraftIssueAsync(client, ceo, 2027, 3, 15, await UploadAsync(client, ceo, SampleFiles.Pdf, "issue.pdf"));
        var (_, draft) = await client.SendAsync(HttpMethod.Get, $"{Magazine}/issues/{id}", token: ceo);
        var (beforePublish, _) = await client.SendAsync(HttpMethod.Get, $"{Public}/issues/2027-03");

        draft["data"]!["status"]!.GetValue<string>().Should().Be("Draft");
        beforePublish.Should().Be(HttpStatusCode.NotFound);

        var (publishStatus, published) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/issues/{id}/publish", new { }, ceo);
        var (publicStatus, page) = await client.SendAsync(HttpMethod.Get, $"{Public}/issues/2027-03");

        publishStatus.Should().Be(HttpStatusCode.OK);
        published["data"]!["status"]!.GetValue<string>().Should().Be("Published");
        publicStatus.Should().Be(HttpStatusCode.OK);
        page["data"]!["number"]!.GetValue<int>().Should().Be(15);
        page["data"]!["titleAr"]!.GetValue<string>().Should().Be("مجلة الضيافة والإدارة");
        page["data"]!["readUrl"]!.GetValue<string>().Should().EndWith("/magazine/issues/2027-03/read");
    }

    [Fact]
    public async Task A_cover_is_uploaded_for_the_magazine_and_no_other_file_can_stand_in_for_it()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await DraftIssueAsync(client, ceo, 2027, 5, 17);
        var cover = await UploadAsync(client, ceo, SampleFiles.Png, "cover.png");
        var pdf = await UploadAsync(client, ceo, SampleFiles.Pdf, "issue.pdf");
        var (_, document) = await client.SendFormAsync("/api/v1/documents/files", new Dictionary<string, string>(), SampleFiles.Png, "evidence.png", ceo);
        var foreign = document["data"]!["id"]!.GetValue<string>();

        var (setStatus, issue) = await client.SendAsync(HttpMethod.Put, $"{Magazine}/issues/{id}", new { coverFileId = cover }, ceo);
        var (pdfAsCover, pdfBody) = await client.SendAsync(HttpMethod.Put, $"{Magazine}/issues/{id}", new { coverFileId = pdf }, ceo);
        var (foreignAsCover, _) = await client.SendAsync(HttpMethod.Put, $"{Magazine}/issues/{id}", new { coverFileId = foreign }, ceo);
        var (unknownAsPdf, _) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/issues",
            new { number = 18, year = 2027, month = 6, title = "June", pdfFileId = Guid.NewGuid() }, ceo);
        using var coverRequest = new HttpRequestMessage(HttpMethod.Get, $"/api/v1/files/{cover}");
        coverRequest.Headers.Authorization = new("Bearer", ceo);
        var coverStatus = (await client.SendAsync(coverRequest, TestContext.Current.CancellationToken)).StatusCode;

        setStatus.Should().Be(HttpStatusCode.OK);
        issue["data"]!["coverFileId"]!.GetValue<string>().Should().Be(cover.ToString());
        pdfAsCover.Should().Be(HttpStatusCode.UnprocessableEntity);
        pdfBody.ErrorCode().Should().Be("Magazine.FileInvalid");
        foreignAsCover.Should().Be(HttpStatusCode.UnprocessableEntity, "a file from another bucket would go public with the issue");
        unknownAsPdf.Should().Be(HttpStatusCode.UnprocessableEntity);
        coverStatus.Should().Be(HttpStatusCode.OK, "the dashboard shows a draft's cover through the signed-in file route");
    }

    [Fact]
    public async Task An_issue_cannot_be_published_without_its_pdf()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await DraftIssueAsync(client, ceo, 2027, 4, 16);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/issues/{id}/publish", new { }, ceo);
        var (scheduleStatus, scheduleBody) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/issues/{id}/schedule",
            new { scheduledAt = DateTime.UtcNow.AddDays(3) }, ceo);

        status.Should().Be(HttpStatusCode.Conflict);
        body.ErrorCode().Should().Be("Magazine.PdfMissing");
        scheduleStatus.Should().Be(HttpStatusCode.Conflict);
        scheduleBody.ErrorCode().Should().Be("Magazine.PdfMissing");
    }

    [Fact]
    public async Task Two_issues_cannot_share_a_month_or_a_number()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        await DraftIssueAsync(client, ceo, 2027, 5, 17);

        var (sameMonth, sameMonthBody) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/issues", new
        {
            number = 18, year = 2027, month = 5, title = "Another issue",
        }, ceo);
        var (sameNumber, sameNumberBody) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/issues", new
        {
            number = 17, year = 2027, month = 6, title = "Another issue",
        }, ceo);

        sameMonth.Should().Be(HttpStatusCode.Conflict);
        sameMonthBody.ErrorCode().Should().Be("Magazine.MonthTaken");
        sameNumber.Should().Be(HttpStatusCode.Conflict);
        sameNumberBody.ErrorCode().Should().Be("Magazine.NumberTaken");
    }

    // The edit screen fills its fields from this GET; it used to return the list row, so the body always opened empty.
    [Fact]
    public async Task An_article_opened_for_editing_carries_its_summary_and_styled_body()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (_, draft) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/articles", new
        {
            title = "A styled article",
            author = "Nour Adel",
            summary = "Short",
            bodyHtml = "<p>Body</p>",
            bodyHtmlAr = "<p style=\"text-align:center\"><span style=\"color:#c00000;font-weight:bold\">نص</span></p>",
        }, ceo);
        var (status, article) = await client.SendAsync(HttpMethod.Get, $"{Magazine}/articles/{draft["data"]!["id"]!.GetValue<string>()}", token: ceo);

        status.Should().Be(HttpStatusCode.OK);
        article["data"]!["summary"]!.GetValue<string>().Should().Be("Short");
        article["data"]!["bodyHtml"]!.GetValue<string>().Should().Be("<p>Body</p>");
        article["data"]!["bodyHtmlAr"]!.GetValue<string>().Should().Contain("text-align: center").And.Contain("font-weight: bold").And.Contain("نص");
    }

    [Fact]
    public async Task An_article_gets_its_slug_and_is_only_public_once_published()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var categoryId = await CategoryAsync(client, ceo);
        var issueId = await DraftIssueAsync(client, ceo, 2027, 7, 19);

        var (status, draft) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/articles", new
        {
            issueId,
            categoryId,
            title = "What the Gulf's hotel pipeline says about 2027",
            author = "Nour Adel",
            summary = "A short look at the pipeline.",
            bodyHtml = "<p>Body</p>",
            pageNumber = 12,
        }, ceo);
        var slug = draft["data"]!["slug"]!.GetValue<string>();
        var (hidden, _) = await client.SendAsync(HttpMethod.Get, $"{Public}/articles/{slug}");
        var (publishStatus, _) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/articles/{draft["data"]!["id"]!.GetValue<string>()}/publish", new { }, ceo);
        var (publicStatus, article) = await client.SendAsync(HttpMethod.Get, $"{Public}/articles/{slug}");

        status.Should().Be(HttpStatusCode.OK);
        slug.Should().Be("what-the-gulf-s-hotel-pipeline-says-about-2027");
        draft["data"]!["status"]!.GetValue<string>().Should().Be("Draft");
        hidden.Should().Be(HttpStatusCode.NotFound);
        publishStatus.Should().Be(HttpStatusCode.OK);
        publicStatus.Should().Be(HttpStatusCode.OK);
        article["data"]!["author"]!.GetValue<string>().Should().Be("Nour Adel");
        article["data"]!["pageNumber"]!.GetValue<int>().Should().Be(12);
        article["data"]!["categoryName"]!.GetValue<string>().Should().Be("Tourism and hospitality");
        article["data"]!["issue"]!["year"]!.GetValue<int>().Should().Be(2027);
        article["data"]!["issue"]!["readUrl"]!.GetValue<string>().Should().EndWith("/read#p=12");
    }

    [Fact]
    public async Task The_public_magazine_home_needs_no_account_and_shows_only_published_issues()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        await CategoryAsync(client, ceo, "Sustainability");
        await DraftIssueAsync(client, ceo, 2027, 8, 20);

        var (status, home) = await client.SendAsync(HttpMethod.Get, Public);
        var (issuesStatus, issues) = await client.SendAsync(HttpMethod.Get, $"{Public}/issues?year=2027");

        status.Should().Be(HttpStatusCode.OK);
        home["data"]!["latestIssue"].Should().BeNull();
        home["data"]!["categories"]!.AsArray().Should().ContainSingle();
        issuesStatus.Should().Be(HttpStatusCode.OK);
        issues["data"]!["items"]!.AsArray().Should().BeEmpty();
    }
}
