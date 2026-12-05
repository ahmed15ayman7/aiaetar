using System.Net;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// R1b: the magazine's public form, the writer's private link, the editorial decisions and the newsletter.
public class MagazineSubmissionTests
{
    private const string Magazine = "/api/v1/magazine";
    private const string Public = "/api/v1/public/magazine";

    private static async Task<Guid> UploadAsync(HttpClient client)
    {
        var (_, uploaded) = await client.SendFormAsync($"{Public}/submissions/files", new Dictionary<string, string>(), SampleFiles.Pdf, "article.pdf");
        return Guid.Parse(uploaded["data"]!["id"]!.GetValue<string>());
    }

    private static async Task<(string Token, string Tracking)> SubmitAsync(HttpClient client, string title = "Revenue management after the boom")
    {
        var fileId = await UploadAsync(client);
        var (_, body) = await client.SendAsync(HttpMethod.Post, $"{Public}/submissions", new
        {
            fullName = "Nour Adel",
            email = "nour@example.com",
            title,
            summary = "A short piece on pricing.",
            fileId,
            consentAccepted = true,
        });
        var statusUrl = body["data"]!["statusUrl"]!.GetValue<string>();
        return (statusUrl.Split('/')[^1], body["data"]!["trackingNumber"]!.GetValue<string>());
    }

    [Fact]
    public async Task A_writer_sends_a_piece_without_an_account_and_follows_it_from_a_private_link()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (token, tracking) = await SubmitAsync(client);
        var (status, view) = await client.SendAsync(HttpMethod.Get, $"{Public}/submissions/{token}");
        var (wrongStatus, _) = await client.SendAsync(HttpMethod.Get, $"{Public}/submissions/ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ");

        status.Should().Be(HttpStatusCode.OK);
        tracking.Should().MatchRegex($@"^MAG-{DateTime.UtcNow.Year}-\d{{4}}$");
        view["data"]!["status"]!.GetValue<string>().Should().Be("Received");
        view["data"]!["trackingNumber"]!.GetValue<string>().Should().Be(tracking);
        view["data"]!["versions"]!.AsArray().Should().ContainSingle();
        view["data"]!["events"]![0]!["status"]!.GetValue<string>().Should().Be("Received");
        view["data"]!.AsObject().ContainsKey("email").Should().BeFalse("the private page never repeats the address back");
        wrongStatus.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task The_form_needs_the_policy_accepted_and_a_file()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var fileId = await UploadAsync(client);

        var (noConsent, noConsentBody) = await client.SendAsync(HttpMethod.Post, $"{Public}/submissions", new
        {
            fullName = "Nour Adel", email = "nour@example.com", title = "Piece", fileId, consentAccepted = false,
        });
        var (noFile, noFileBody) = await client.SendAsync(HttpMethod.Post, $"{Public}/submissions", new
        {
            fullName = "Nour Adel", email = "nour@example.com", title = "Piece", fileId = Guid.NewGuid(), consentAccepted = true,
        });
        var (noEmail, noEmailBody) = await client.SendAsync(HttpMethod.Post, $"{Public}/submissions", new
        {
            fullName = "Nour Adel", email = "not-an-email", title = "Piece", fileId, consentAccepted = true,
        });

        noConsent.Should().Be(HttpStatusCode.BadRequest);
        noConsentBody.ErrorCode().Should().Be("Magazine.ConsentRequired");
        noFile.Should().Be(HttpStatusCode.BadRequest);
        noFileBody.ErrorCode().Should().Be("Magazine.FileMissing");
        noEmail.Should().Be(HttpStatusCode.BadRequest);
        noEmailBody.ErrorCode().Should().Be("Magazine.EmailInvalid");
    }

    [Fact]
    public async Task The_editor_asks_for_revisions_and_the_writer_sends_a_new_version_that_keeps_the_old_one()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (token, tracking) = await SubmitAsync(client);

        var (_, queue) = await client.SendAsync(HttpMethod.Get, $"{Magazine}/submissions?status=Received", token: ceo);
        var id = queue["data"]!["items"]![0]!["id"]!.GetValue<string>();
        var (decideStatus, decided) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/submissions/{id}/decide",
            new { status = "RevisionsRequested", note = "Please add the occupancy figures." }, ceo);

        var newFile = await UploadAsync(client);
        var (revisionStatus, revised) = await client.SendAsync(HttpMethod.Post, $"{Public}/submissions/{token}/revisions",
            new { fileId = newFile, note = "Added the figures." });
        var (acceptStatus, _) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/submissions/{id}/decide",
            new { status = "Accepted", note = "Ready for the December issue." }, ceo);
        var (lateRevision, lateBody) = await client.SendAsync(HttpMethod.Post, $"{Public}/submissions/{token}/revisions",
            new { fileId = newFile });

        decideStatus.Should().Be(HttpStatusCode.OK);
        decided["data"]!["status"]!.GetValue<string>().Should().Be("RevisionsRequested");
        revisionStatus.Should().Be(HttpStatusCode.OK);
        revised["data"]!["versions"]!.AsArray().Should().HaveCount(2);
        revised["data"]!["versions"]![1]!["note"]!.GetValue<string>().Should().Be("Added the figures.");
        revised["data"]!["decisionNote"]!.GetValue<string>().Should().Be("Please add the occupancy figures.");
        acceptStatus.Should().Be(HttpStatusCode.OK);
        lateRevision.Should().Be(HttpStatusCode.Conflict);
        lateBody.ErrorCode().Should().Be("Magazine.RevisionNotAllowed");
        tracking.Should().StartWith("MAG-");
    }

    [Fact]
    public async Task The_newsletter_is_double_opt_in_and_unknown_links_are_refused()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (first, firstBody) = await client.SendAsync(HttpMethod.Post, $"{Public}/subscriptions", new { email = "reader@example.com" });
        var (again, againBody) = await client.SendAsync(HttpMethod.Post, $"{Public}/subscriptions", new { email = "reader@example.com" });
        var (badConfirm, _) = await client.SendAsync(HttpMethod.Get, $"{Public}/subscriptions/confirm/NOPE");
        var (badEmail, badEmailBody) = await client.SendAsync(HttpMethod.Post, $"{Public}/subscriptions", new { email = "nope" });

        first.Should().Be(HttpStatusCode.OK);
        firstBody["message"]!.GetValue<string>().Should().Contain("confirmation");
        again.Should().Be(HttpStatusCode.OK);
        againBody["message"]!.GetValue<string>().Should().Contain("confirmation");
        badConfirm.Should().Be(HttpStatusCode.NotFound);
        badEmail.Should().Be(HttpStatusCode.BadRequest);
        badEmailBody.ErrorCode().Should().Be("Magazine.EmailInvalid");
    }

    [Fact]
    public async Task The_reader_reports_views_and_the_endpoint_never_fails_on_a_bad_kind()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, issue) = await client.SendAsync(HttpMethod.Post, $"{Magazine}/issues", new
        {
            number = 21, year = 2027, month = 9, title = "Autumn issue",
        }, ceo);
        var issueId = issue["data"]!["id"]!.GetValue<string>();

        var (view, _) = await client.SendAsync(HttpMethod.Post, $"{Public}/metrics", new { issueId, kind = "View" });
        var (again, _) = await client.SendAsync(HttpMethod.Post, $"{Public}/metrics", new { issueId, kind = "View" });
        var (bad, _) = await client.SendAsync(HttpMethod.Post, $"{Public}/metrics", new { issueId, kind = "Sideways" });

        view.Should().Be(HttpStatusCode.NoContent);
        again.Should().Be(HttpStatusCode.NoContent);
        bad.Should().Be(HttpStatusCode.NoContent);
    }
}
