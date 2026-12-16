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
        var id = await DraftIssueAsync(client, ceo, 2027, 3, 15, Guid.NewGuid());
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
