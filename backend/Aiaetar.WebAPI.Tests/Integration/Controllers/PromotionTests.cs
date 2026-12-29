using System.Net;

using Aiaetar.Data.Contexts;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// "Activate in real data": a record made in the test environment is copied into the live database.
public class PromotionTests
{
    private static readonly Dictionary<string, string> InTest = new() { [DataEnvironment.Header] = DataEnvironment.Test };

    private static object Program(string code, string title = "Course tried in test") => new
    {
        code,
        title,
        titleAr = "دورة جربناها",
        category = "Course",
        fee = 1500,
        status = "Draft",
    };

    private static object Trainer(string idNumber) => new
    {
        fullName = "Mona Adel Trainer",
        fullNameAr = "منى عادل",
        idDocumentType = "NationalId",
        idNumber,
        nationality = "EG",
        roles = new[] { new { role = "Trainer", specialty = "Front office" } },
    };

    [Fact]
    public async Task A_cohort_brings_its_programme_modules_and_trainer_along_into_live_data()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (_, program) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("PRM-101"), ceo, InTest);
        var programId = program["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Put, $"/api/v1/programs/{programId}/modules",
            new { modules = new[] { new { title = "Welcome desk", hours = 6 }, new { title = "Reservations", hours = 8 } } }, ceo, InTest);
        var (_, trainer) = await client.SendAsync(HttpMethod.Post, "/api/v1/people", Trainer("29001011234567"), ceo, InTest);
        var trainerId = trainer["data"]!["id"]!.GetValue<string>();
        var (_, cohort) = await client.SendAsync(HttpMethod.Post, "/api/v1/cohorts", new
        {
            programId,
            type = "Open",
            status = "Planned",
            startDate = "2031-03-01",
            endDate = "2031-04-01",
            capacity = 20,
            trainerIds = new[] { trainerId },
        }, ceo, InTest);
        var cohortId = cohort["data"]!["id"]!.GetValue<string>();

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/cohorts/{cohortId}", token: ceo, headers: InTest);
        var (liveCohort, liveCohortBody) = await client.SendAsync(HttpMethod.Get, $"/api/v1/cohorts/{cohortId}", token: ceo);
        var (_, liveProgram) = await client.SendAsync(HttpMethod.Get, $"/api/v1/programs/{programId}", token: ceo);
        var (liveTrainer, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/people/{trainerId}", token: ceo);

        status.Should().Be(HttpStatusCode.OK, body.ToJsonString());
        body["data"]!["records"]!.GetValue<int>().Should().Be(3, "the cohort, its programme and its trainer");
        liveCohort.Should().Be(HttpStatusCode.OK);
        liveCohortBody["data"]!["trainers"]!.AsArray().Should().ContainSingle();
        liveProgram["data"]!["modules"]!.AsArray().Select(m => m!["title"]!.GetValue<string>()).Should().Equal("Welcome desk", "Reservations");
        liveTrainer.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Activating_again_overwrites_the_live_copy_instead_of_adding_a_second()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, program) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("PRM-202"), ceo, InTest);
        var programId = program["data"]!["id"]!.GetValue<string>();

        await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/programs/{programId}", token: ceo, headers: InTest);
        await client.SendAsync(HttpMethod.Put, $"/api/v1/programs/{programId}", Program("PRM-202", "Renamed in test"), ceo, InTest);
        var (again, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/programs/{programId}", token: ceo, headers: InTest);
        var (_, live) = await client.SendAsync(HttpMethod.Get, $"/api/v1/programs/{programId}", token: ceo);

        again.Should().Be(HttpStatusCode.OK);
        live["data"]!["title"]!.GetValue<string>().Should().Be("Renamed in test");
        factory.ReadRaw("SELECT COUNT(*) FROM Programs WHERE Code = 'PRM-202'").Should().Be("1");
    }

    [Fact]
    public async Task A_code_live_data_already_uses_is_refused_and_nothing_is_written()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("PRM-303", "The live one"), ceo);
        var (_, program) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("PRM-303", "The test one"), ceo, InTest);
        var programId = program["data"]!["id"]!.GetValue<string>();

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/programs/{programId}", token: ceo, headers: InTest);

        status.Should().Be(HttpStatusCode.Conflict);
        body.ErrorCode().Should().Be("Promotion.CodeTaken");
        factory.ReadRaw("SELECT Title FROM Programs WHERE Code = 'PRM-303'").Should().Be("The live one");
    }

    [Fact]
    public async Task Activating_from_live_data_is_refused()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, facility) = await client.SendAsync(HttpMethod.Post, "/api/v1/facilities", new { name = "Live academy" }, ceo);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/facilities/{facility["data"]!["id"]!.GetValue<string>()}", token: ceo);

        status.Should().Be(HttpStatusCode.BadRequest);
        body.ErrorCode().Should().Be("Promotion.NotInTest");
    }

    [Fact]
    public async Task A_facility_is_activated_and_an_editor_without_the_permission_cannot()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");
        var (_, facility) = await client.SendAsync(HttpMethod.Post, "/api/v1/facilities", new { name = "Academy tried in test" }, ceo, InTest);
        var id = facility["data"]!["id"]!.GetValue<string>();

        var (forbidden, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/facilities/{id}", token: editor, headers: InTest);
        var (status, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/facilities/{id}", token: ceo, headers: InTest);
        var (live, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/facilities/{id}", token: ceo);

        forbidden.Should().Be(HttpStatusCode.Forbidden);
        status.Should().Be(HttpStatusCode.OK);
        live.Should().Be(HttpStatusCode.OK);
    }

    private static object Issue(int number, int month) => new { number, year = 2031, month, title = $"Issue {number}", titleAr = "عدد" };

    private static object Article(string slug, string? issueId = null, string? categoryId = null) =>
        new { issueId, categoryId, slug, title = "Hotels after the season", titleAr = "الفنادق بعد الموسم", author = "Mona Adel", bodyHtml = "<p>Occupancy after the summer.</p>" };

    [Fact]
    public async Task An_issue_brings_its_articles_and_an_article_joins_the_live_category_with_the_same_slug()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, liveCategory) = await client.SendAsync(HttpMethod.Post, "/api/v1/magazine/categories", new { slug = "research", name = "Research" }, ceo);
        var (_, testCategory) = await client.SendAsync(HttpMethod.Post, "/api/v1/magazine/categories", new { slug = "research", name = "Research" }, ceo, InTest);
        var (_, issue) = await client.SendAsync(HttpMethod.Post, "/api/v1/magazine/issues", Issue(31, 1), ceo, InTest);
        var issueId = issue["data"]!["id"]!.GetValue<string>();
        var (_, article) = await client.SendAsync(HttpMethod.Post, "/api/v1/magazine/articles",
            Article("hotels-after-the-season", issueId, testCategory["data"]!["id"]!.GetValue<string>()), ceo, InTest);
        var articleId = article["data"]!["id"]!.GetValue<string>();

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/issues/{issueId}", token: ceo, headers: InTest);
        var (liveIssue, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/magazine/issues/{issueId}", token: ceo);
        var (liveArticle, liveArticleBody) = await client.SendAsync(HttpMethod.Get, $"/api/v1/magazine/articles/{articleId}", token: ceo);

        status.Should().Be(HttpStatusCode.OK, body.ToJsonString());
        body["data"]!["records"]!.GetValue<int>().Should().Be(2, "the issue and its article");
        liveIssue.Should().Be(HttpStatusCode.OK);
        liveArticle.Should().Be(HttpStatusCode.OK);
        liveArticleBody["data"]!["categoryId"]!.GetValue<string>().Should().Be(liveCategory["data"]!["id"]!.GetValue<string>());
    }

    [Fact]
    public async Task An_article_brings_its_issue_along_into_live_data()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, issue) = await client.SendAsync(HttpMethod.Post, "/api/v1/magazine/issues", Issue(32, 2), ceo, InTest);
        var issueId = issue["data"]!["id"]!.GetValue<string>();
        var (_, article) = await client.SendAsync(HttpMethod.Post, "/api/v1/magazine/articles", Article("alone", issueId), ceo, InTest);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/articles/{article["data"]!["id"]}", token: ceo, headers: InTest);
        var (liveIssue, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/magazine/issues/{issueId}", token: ceo);

        status.Should().Be(HttpStatusCode.OK, body.ToJsonString());
        body["data"]!["records"]!.GetValue<int>().Should().Be(2);
        liveIssue.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task An_issue_whose_number_live_data_already_uses_is_refused()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        await client.SendAsync(HttpMethod.Post, "/api/v1/magazine/issues", Issue(33, 3), ceo);
        var (_, issue) = await client.SendAsync(HttpMethod.Post, "/api/v1/magazine/issues", Issue(33, 4), ceo, InTest);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/issues/{issue["data"]!["id"]}", token: ceo, headers: InTest);

        status.Should().Be(HttpStatusCode.Conflict);
        body["errorCode"]!.GetValue<string>().Should().Be("Promotion.IssueTaken");
    }

    [Fact]
    public async Task An_article_whose_link_live_data_already_uses_is_refused()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        await client.SendAsync(HttpMethod.Post, "/api/v1/magazine/articles", Article("same-link"), ceo);
        var (_, article) = await client.SendAsync(HttpMethod.Post, "/api/v1/magazine/articles", Article("same-link"), ceo, InTest);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/articles/{article["data"]!["id"]}", token: ceo, headers: InTest);

        status.Should().Be(HttpStatusCode.Conflict);
        body["errorCode"]!.GetValue<string>().Should().Be("Promotion.SlugTaken");
    }

    private static async Task<string> TestPersonAsync(HttpClient client, string ceo, string idNumber)
    {
        var (_, person) = await client.SendAsync(HttpMethod.Post, "/api/v1/people", Trainer(idNumber), ceo, InTest);
        return person["data"]!["id"]!.GetValue<string>();
    }

    private static async Task<string> TestQualificationAsync(HttpClient client, string officer, string personId)
    {
        var (_, draft) = await client.SendAsync(HttpMethod.Post, "/api/v1/certificates",
            new { templateCode = "QLF", personId, fields = new Dictionary<string, string> { ["field"] = "Front office" }, eligibilityConfirmed = true }, officer, InTest);
        return draft["data"]!["id"]!.GetValue<string>();
    }

    [Fact]
    public async Task A_certificate_approved_in_test_arrives_in_live_data_as_a_draft_with_no_serial()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var id = await TestQualificationAsync(client, officer, await TestPersonAsync(client, ceo, "29101011234561"));
        await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/submit", token: officer, headers: InTest);
        var (_, approved) = await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo, InTest);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/certificates/{id}", token: officer, headers: InTest);
        var (liveStatus, live) = await client.SendAsync(HttpMethod.Get, $"/api/v1/certificates/{id}", token: ceo);

        approved["data"]!["serial"]!.GetValue<string>().Should().NotBeNullOrEmpty("it was issued in test");
        status.Should().Be(HttpStatusCode.OK, body.ToJsonString());
        body["data"]!["records"]!.GetValue<int>().Should().Be(2, "the certificate and its holder");
        liveStatus.Should().Be(HttpStatusCode.OK);
        live["data"]!["status"]!.GetValue<string>().Should().Be("Draft");
        live["data"]!["serial"].Should().BeNull("a live serial is given by live approval");
        live["data"]!["versions"]!.AsArray().Should().ContainSingle();
    }

    [Fact]
    public async Task Once_live_data_has_approved_the_certificate_activating_it_again_is_refused()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var id = await TestQualificationAsync(client, officer, await TestPersonAsync(client, ceo, "29101011234562"));
        await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/certificates/{id}", token: officer, headers: InTest);
        await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/submit", token: officer);
        var (approved, approvedBody) = await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/certificates/{id}", token: officer, headers: InTest);

        approved.Should().Be(HttpStatusCode.OK, approvedBody.ToJsonString());
        status.Should().Be(HttpStatusCode.Conflict);
        body.ErrorCode().Should().Be("Promotion.AlreadyIssued");
    }

    [Fact]
    public async Task A_training_certificate_whose_holder_is_not_registered_in_live_data_is_refused()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (_, program) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("PRM-404"), ceo, InTest);
        var (_, cohort) = await client.SendAsync(HttpMethod.Post, "/api/v1/cohorts", new
        {
            programId = program["data"]!["id"]!.GetValue<string>(),
            type = "Open",
            status = "Open",
            startDate = "2031-03-01",
            endDate = "2031-04-01",
            capacity = 20,
        }, ceo, InTest);
        var personId = await TestPersonAsync(client, ceo, "29101011234563");
        var (_, enrollment) = await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{cohort["data"]!["id"]}/enrollments", new { personId }, ceo, InTest);
        var enrollmentId = enrollment["data"]!["id"]!.GetValue<string>();
        await client.SendFormAsync($"/api/v1/enrollments/{enrollmentId}/receipt", SampleFiles.Receipt(), SampleFiles.Png, token: ceo, headers: InTest);
        await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/payment/confirm",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo, InTest);
        var (drafted, draft) = await client.SendAsync(HttpMethod.Post, "/api/v1/certificates",
            new { templateCode = "TRN", personId, enrollmentId, eligibilityConfirmed = true }, officer, InTest);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/certificates/{draft["data"]!["id"]}", token: officer, headers: InTest);

        drafted.Should().Be(HttpStatusCode.Created, draft.ToJsonString());
        status.Should().Be(HttpStatusCode.Conflict);
        body.ErrorCode().Should().Be("Promotion.EnrollmentMissing");
    }

    [Fact]
    public async Task A_document_arrives_in_live_data_as_a_draft_with_its_facility()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (_, facility) = await client.SendAsync(HttpMethod.Post, "/api/v1/facilities", new { name = "Test-only academy", nameAr = "أكاديمية للتجربة" }, ceo, InTest);
        var (_, uploaded) = await client.SendFormAsync("/api/v1/documents/files", new Dictionary<string, string>(), SampleFiles.Pdf, "report.pdf", officer, InTest);
        var (_, draft) = await client.SendAsync(HttpMethod.Post, "/api/v1/documents", new
        {
            kind = "InternalAudit",
            facilityId = facility["data"]!["id"]!.GetValue<string>(),
            sourceFileArId = uploaded["data"]!["id"]!.GetValue<string>(),
        }, officer, InTest);
        var id = draft["data"]!["id"]!.GetValue<string>();

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/documents/{id}", token: officer, headers: InTest);
        var (liveStatus, live) = await client.SendAsync(HttpMethod.Get, $"/api/v1/documents/{id}", token: ceo);

        status.Should().Be(HttpStatusCode.OK, body.ToJsonString());
        body["data"]!["records"]!.GetValue<int>().Should().Be(2, "the document and its facility");
        liveStatus.Should().Be(HttpStatusCode.OK);
        live["data"]!["status"]!.GetValue<string>().Should().Be("Draft");
        using var file = await client.GetRawAsync($"/api/v1/files/{live["data"]!["sourceFileArId"]!.GetValue<string>()}", ceo);
        file.StatusCode.Should().Be(HttpStatusCode.OK, "the Arabic file came along");
    }
}
