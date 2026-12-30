using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// R1b: the other documents. The transcript is generated from a completed enrollment; the four reports prepared
// outside the system arrive as a PDF; every one of them gets a number, a QR and a public page.
public class DocumentTests
{
    private const string Documents = "/api/v1/documents";
    private const string Facilities = "/api/v1/facilities";
    private const string Public = "/api/v1/public/documents";

    private static async Task<(string Access, string Key)> OfficerAsync(HttpClient client) =>
        await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

    private static async Task<string> EnrollmentAsync(HttpClient client, string token, string status)
    {
        var (_, body) = await client.SendAsync(HttpMethod.Get, $"/api/v1/enrollments?status={status}&pageSize=5", token: token);
        return body["data"]!["items"]![0]!["id"]!.GetValue<string>();
    }

    private static async Task<string> FacilityAsync(HttpClient client, string token)
    {
        var (_, body) = await client.SendAsync(HttpMethod.Get, $"{Facilities}?search=red%20sea", token: token);
        return body["data"]!["items"]![0]!["id"]!.GetValue<string>();
    }

    private static async Task<string> UploadedReportAsync(HttpClient client, string officer, string facilityId, string kind)
    {
        var (_, uploaded) = await client.SendFormAsync($"{Documents}/files", new Dictionary<string, string>(), SampleFiles.Pdf, "report.pdf", officer);
        var fileId = uploaded["data"]!["id"]!.GetValue<string>();
        var (_, draft) = await client.SendAsync(HttpMethod.Post, Documents, new { kind, facilityId, sourceFileId = fileId }, officer);
        return draft["data"]!["id"]!.GetValue<string>();
    }

    [Fact]
    public async Task A_results_transcript_is_generated_from_the_completed_enrollment()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var enrollmentId = await EnrollmentAsync(client, officer, "Completed");

        var (status, draft) = await client.SendAsync(HttpMethod.Post, Documents, new { kind = "ResultsTranscript", enrollmentId }, officer);

        status.Should().Be(HttpStatusCode.OK);
        draft["data"]!["kind"]!.GetValue<string>().Should().Be("ResultsTranscript");
        draft["data"]!["status"]!.GetValue<string>().Should().Be("Draft");
        draft["data"]!["number"].Should().BeNull();
        var summary = draft["data"]!["summary"]!.GetValue<string>();
        summary.Should().Contain("Programme:").And.Contain("hours").And.Contain("Completed");
        draft["data"]!["summaryAr"]!.GetValue<string>().Should().Contain("البرنامج");
        draft["data"]!["holderName"]!.GetValue<string>().Should().NotBeNullOrWhiteSpace();
        draft["data"]!["personId"]!.GetValue<string>().Should().NotBeNullOrWhiteSpace();
    }

    [Fact]
    public async Task A_transcript_is_refused_for_an_enrollment_that_has_not_completed()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var registered = await EnrollmentAsync(client, officer, "Registered");

        var (status, body) = await client.SendAsync(HttpMethod.Post, Documents, new { kind = "ResultsTranscript", enrollmentId = registered }, officer);
        var (missingStatus, missingBody) = await client.SendAsync(HttpMethod.Post, Documents,
            new { kind = "ResultsTranscript", enrollmentId = Guid.NewGuid() }, officer);

        status.Should().Be(HttpStatusCode.Conflict);
        body.ErrorCode().Should().Be("Documents.EnrollmentIncomplete");
        missingStatus.Should().Be(HttpStatusCode.NotFound);
        missingBody.ErrorCode().Should().Be("Documents.EnrollmentNotFound");
    }

    [Fact]
    public async Task An_uploaded_report_cannot_be_drafted_without_its_pdf()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var facilityId = await FacilityAsync(client, officer);

        var (status, body) = await client.SendAsync(HttpMethod.Post, Documents,
            new { kind = "ReadinessAssessment", facilityId }, officer);
        var (noFacility, noFacilityBody) = await client.SendAsync(HttpMethod.Post, Documents,
            new { kind = "ReadinessAssessment", sourceFileId = Guid.NewGuid() }, officer);

        status.Should().Be(HttpStatusCode.BadRequest);
        body.ErrorCode().Should().Be("Documents.SourceMissing");
        noFacility.Should().Be(HttpStatusCode.BadRequest);
        noFacilityBody.ErrorCode().Should().Be("Documents.FacilityRequired");
    }

    [Fact]
    public async Task The_ceo_approval_issues_the_report_and_the_public_page_shows_it()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var facilityId = await FacilityAsync(client, officer);
        var id = await UploadedReportAsync(client, officer, facilityId, "ReadinessAssessment");

        await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/submit", new { }, officer);
        var (status, issued) = await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var code = issued["data"]!["verifyCode"]!.GetValue<string>();
        var (_, page) = await client.SendAsync(HttpMethod.Get, $"{Public}/{code}");

        status.Should().Be(HttpStatusCode.OK);
        issued["data"]!["status"]!.GetValue<string>().Should().Be("Issued");
        issued["data"]!["number"]!.GetValue<string>().Should().MatchRegex($@"^DOC-RAR-{DateTime.UtcNow.Year}-\d{{5}}$");
        page["data"]!["status"]!.GetValue<string>().Should().Be("Valid");
        page["data"]!["kindName"]!.GetValue<string>().Should().Be("Readiness assessment report");
        page["data"]!["holderName"]!.GetValue<string>().Should().Be("Red Sea Hospitality Group");
        page["data"]!["number"]!.GetValue<string>().Should().Be(issued["data"]!["number"]!.GetValue<string>());
    }

    [Fact]
    public async Task An_officer_without_the_permission_cannot_approve_and_a_withdrawn_report_leaves_the_valid_list()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, officerKey) = await OfficerAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var facilityId = await FacilityAsync(client, officer);
        var id = await UploadedReportAsync(client, officer, facilityId, "InternalAudit");
        await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/submit", new { }, officer);

        var (noPermission, _) = await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/approve",
            new { twoFactorCode = Totp.Now(officerKey) }, officer);
        var (_, issued) = await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var code = issued["data"]!["verifyCode"]!.GetValue<string>();
        var (withdrawnStatus, withdrawn) = await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/withdraw",
            new { reason = "Issued against the wrong facility", twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var (_, page) = await client.SendAsync(HttpMethod.Get, $"{Public}/{code}");

        noPermission.Should().Be(HttpStatusCode.Forbidden);
        withdrawnStatus.Should().Be(HttpStatusCode.OK);
        withdrawn["data"]!["status"]!.GetValue<string>().Should().Be("Withdrawn");
        page["data"]!["status"]!.GetValue<string>().Should().Be("Withdrawn");
    }

    [Fact]
    public async Task Whoever_may_approve_documents_approves_one_they_prepared()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await UploadedReportAsync(client, ceo, await FacilityAsync(client, ceo), "InternalAudit");
        await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/submit", new { }, ceo);

        // Still never without the second factor.
        var (wrongCode, _) = await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/approve", new { twoFactorCode = "000000" }, ceo);
        var (status, issued) = await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);

        wrongCode.Should().NotBe(HttpStatusCode.OK);
        status.Should().Be(HttpStatusCode.OK, issued.ToJsonString());
        issued["data"]!["status"]!.GetValue<string>().Should().Be("Issued");
    }

    [Theory]
    [InlineData("Manual", "DOC-MAN-", "دليل تشغيل")]
    [InlineData("InstitutionalManual", "DOC-INS-", "الدليل المؤسسي")]
    public async Task A_manual_keeps_the_code_printed_in_it_from_the_draft_to_the_public_page(string kind, string numberPrefix, string kindNameAr)
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var facilityId = await FacilityAsync(client, officer);

        // The code is there before the PDF, and answers nothing until the manual is approved.
        var (_, draft) = await client.SendAsync(HttpMethod.Post, Documents,
            new { kind, facilityId, title = "SOP manual", titleAr = "دليل الإجراءات" }, officer);
        var id = draft["data"]!["id"]!.GetValue<string>();
        var code = draft["data"]!["verifyCode"]!.GetValue<string>();
        draft["data"]!["verifyUrl"]!.GetValue<string>().Should().EndWith($"/verify/document/{code}");
        var (hidden, _) = await client.SendAsync(HttpMethod.Get, $"{Public}/{code}");
        hidden.Should().Be(HttpStatusCode.NotFound);

        var (early, earlyBody) = await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/submit", new { }, officer);
        early.Should().Be(HttpStatusCode.Conflict);
        earlyBody.ErrorCode().Should().Be("Documents.SourceMissing");
        var (unknown, _) = await client.SendAsync(HttpMethod.Put, $"{Documents}/{id}", new { sourceFileId = Guid.NewGuid() }, officer);
        unknown.Should().Be(HttpStatusCode.NotFound);

        var (_, uploaded) = await client.SendFormAsync($"{Documents}/files", new Dictionary<string, string>(), SampleFiles.Pdf, "manual.pdf", officer);
        var fileId = uploaded["data"]!["id"]!.GetValue<string>();
        var (_, updated) = await client.SendAsync(HttpMethod.Put, $"{Documents}/{id}", new { sourceFileId = fileId }, officer);
        updated["data"]!["sourceFileId"]!.GetValue<string>().Should().Be(fileId);
        updated["data"]!["title"]!.GetValue<string>().Should().Be("SOP manual");

        await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/submit", new { }, officer);
        var (_, issued) = await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        issued["data"]!["verifyCode"]!.GetValue<string>().Should().Be(code);
        issued["data"]!["number"]!.GetValue<string>().Should().StartWith(numberPrefix);

        var (_, page) = await client.SendAsync(HttpMethod.Get, $"{Public}/{code}");
        page["data"]!["status"]!.GetValue<string>().Should().Be("Valid");
        page["data"]!["titleAr"]!.GetValue<string>().Should().Be("دليل الإجراءات");
        page["data"]!["kindNameAr"]!.GetValue<string>().Should().Be(kindNameAr);
    }

    [Fact]
    public async Task Another_bodys_certificate_names_its_issuer_and_links_to_iaf_and_never_reads_as_issued_here()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var facilityId = await FacilityAsync(client, officer);
        const string iaf = "https://www.iafcertsearch.org/certified-entity/abc";
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        Task<(HttpStatusCode Status, JsonNode Body)> Draft(string? issuer, DateOnly until, string? url) => client.SendAsync(HttpMethod.Post, Documents, new
        {
            kind = "ExternalCertificate", facilityId, title = "ISO 9001:2015", summary = "Real estate", externalIssuer = issuer,
            externalNumber = "X-1", externalIssuedOn = today.AddYears(-1), externalValidUntil = until, externalUrl = url,
        }, officer);

        foreach (var (issuer, until, url) in new (string?, DateOnly, string?)[]
        {
            (null, today, iaf), ("ABC", today.AddYears(-2), iaf), ("ABC", today, "https://example.com/iafcertsearch.org"),
            ("ABC", today, "https://iafcertsearch.org.example.com/x"), ("ABC", today, "javascript:alert(1)"), ("ABC", today, "http://www.iafcertsearch.org/x"),
        })
            ((int)(await Draft(issuer, until, url)).Status).Should().BeOneOf(400, 422);

        // The link may come later, while it is still a draft.
        var (_, draft) = await Draft("ABC Global", today.AddMonths(1), null);
        var id = draft["data"]!["id"]!.GetValue<string>();
        var code = draft["data"]!["verifyCode"]!.GetValue<string>();
        var (_, uploaded) = await client.SendFormAsync($"{Documents}/files", new Dictionary<string, string>(), SampleFiles.Pdf, "iso.pdf", officer);
        (await client.SendAsync(HttpMethod.Put, $"{Documents}/{id}", new { externalValidUntil = today.AddYears(-3) }, officer)).Item1.Should().Be(HttpStatusCode.BadRequest);
        (await client.SendAsync(HttpMethod.Put, $"{Documents}/{id}", new { externalUrl = iaf, sourceFileId = uploaded["data"]!["id"]!.GetValue<string>() }, officer)).Item1.Should().Be(HttpStatusCode.OK);
        await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/submit", new { }, officer);
        var (_, issued) = await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/approve", new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        issued["data"]!["number"]!.GetValue<string>().Should().StartWith("DOC-EXT-");

        var page = (await client.SendAsync(HttpMethod.Get, $"{Public}/{code}")).Item2["data"]!;
        page["status"]!.GetValue<string>().Should().Be("Valid");
        page["externalIssuer"]!.GetValue<string>().Should().Be("ABC Global");
        page["externalNumber"]!.GetValue<string>().Should().Be("X-1");
        page["externalUrl"]!.GetValue<string>().Should().Be(iaf);
        page["scope"]!.GetValue<string>().Should().Be("Real estate");
        page["expiresAt"]!.GetValue<DateTime>().Date.Should().Be(today.AddMonths(1).ToDateTime(TimeOnly.MinValue));
        page["disclaimer"]!.GetValue<string>().Should().Contain("ABC Global");
        page["hasFile"]!.GetValue<bool>().Should().BeTrue();
    }

    [Fact]
    public async Task Another_bodys_certificate_is_looked_up_by_its_own_number()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var facilityId = await FacilityAsync(client, officer);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        Task<(HttpStatusCode Status, JsonNode Body)> Draft(string number, DateOnly until) => client.SendAsync(HttpMethod.Post, Documents, new
        {
            kind = "ExternalCertificate", facilityId, externalIssuer = "ABC", externalNumber = number, externalIssuedOn = today.AddYears(-2), externalValidUntil = until,
        }, officer);
        static string Id(JsonNode body) => body["data"]!["id"]!.GetValue<string>();

        // A mistyped number gives its code back once the draft is deleted or its number corrected.
        var (_, first) = await Draft("SMP281OH&S", today.AddDays(-1));
        first["data"]!["verifyUrl"]!.GetValue<string>().Should().EndWith("/verify/document/SMP281OHS");
        var (taken, takenBody) = await Draft("smp 281-ohs", today);
        // It ran out yesterday, so a renewal may take the number over.
        taken.Should().Be(HttpStatusCode.OK, takenBody.ToJsonString());
        var (live, liveBody) = await Draft("SMP281OH&S", today);
        live.Should().Be(HttpStatusCode.Conflict);
        liveBody.ErrorCode().Should().Be("Documents.ExternalNumberTaken");
        await client.SendAsync(HttpMethod.Delete, $"{Documents}/{Id(takenBody)}", token: officer);
        var (again, record) = await Draft("SMP999", today);
        again.Should().Be(HttpStatusCode.OK);
        var id = Id(record);
        var (_, uploaded) = await client.SendFormAsync($"{Documents}/files", new Dictionary<string, string>(), SampleFiles.Pdf, "iso.pdf", officer);
        var (_, corrected) = await client.SendAsync(HttpMethod.Put, $"{Documents}/{id}", new { externalNumber = "SMP281OH&S", sourceFileId = Id(uploaded) }, officer);
        corrected["data"]!["verifyUrl"]!.GetValue<string>().Should().EndWith("/verify/document/SMP281OHS");
        await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/submit", new { }, officer);
        await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/approve", new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);

        foreach (var typed in new[] { "SMP281OHS", "smp281oh%26s", "SMP2810HS" })
            (await client.SendAsync(HttpMethod.Get, $"{Public}/{typed}")).Item2["data"]!["externalNumber"]!.GetValue<string>().Should().Be("SMP281OH&S");
    }

    [Fact]
    public async Task A_manual_already_printed_brings_its_own_code_once()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var facilityId = await FacilityAsync(client, officer);
        Task<(HttpStatusCode Status, System.Text.Json.Nodes.JsonNode Body)> Draft(string verifyCode) =>
            client.SendAsync(HttpMethod.Post, Documents, new { kind = "Manual", facilityId, verifyCode }, officer);

        var (_, draft) = await Draft("ab12cd34ef");
        draft["data"]!["verifyCode"]!.GetValue<string>().Should().Be("AB12CD34EF");

        // Still taken once its document is deleted, and a malformed code is refused.
        await client.SendAsync(HttpMethod.Delete, $"{Documents}/{draft["data"]!["id"]!.GetValue<string>()}", token: officer);
        var (taken, takenBody) = await Draft("AB12CD34EF");
        taken.Should().Be(HttpStatusCode.Conflict);
        takenBody.ErrorCode().Should().Be("Documents.CodeTaken");
        (await Draft("ILOU-1")).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task A_document_carries_an_Arabic_and_an_English_file_and_either_is_enough()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var facilityId = await FacilityAsync(client, officer);
        async Task<string> Upload(string name) =>
            (await client.SendFormAsync($"{Documents}/files", new Dictionary<string, string>(), SampleFiles.Pdf, name, officer)).Body["data"]!["id"]!.GetValue<string>();
        var arabic = await Upload("ar.pdf");
        var english = await Upload("en.pdf");

        var (_, draft) = await client.SendAsync(HttpMethod.Post, Documents, new { kind = "InternalAudit", facilityId, sourceFileArId = arabic }, officer);
        var path = $"{Documents}/{draft["data"]!["id"]!.GetValue<string>()}";
        draft["data"]!["sourceFileArId"]!.GetValue<string>().Should().Be(arabic);
        draft["data"]!["sourceFileId"].Should().BeNull();

        // The second language arrives without touching the first, and an unknown file is refused.
        var (_, both) = await client.SendAsync(HttpMethod.Put, path, new { sourceFileId = english }, officer);
        both["data"]!["sourceFileArId"]!.GetValue<string>().Should().Be(arabic);
        both["data"]!["sourceFileId"]!.GetValue<string>().Should().Be(english);
        var (unknown, _) = await client.SendAsync(HttpMethod.Put, path, new { sourceFileArId = Guid.NewGuid() }, officer);
        unknown.Should().Be(HttpStatusCode.NotFound);

        var (_, arabicOnly) = await client.SendAsync(HttpMethod.Post, Documents, new { kind = "FollowUp", facilityId, sourceFileArId = arabic }, officer);
        var (submitted, _) = await client.SendAsync(HttpMethod.Post, $"{Documents}/{arabicOnly["data"]!["id"]!.GetValue<string>()}/submit", new { }, officer);
        submitted.Should().Be(HttpStatusCode.OK);
    }

    [Theory]
    [InlineData("Manual", true)]
    [InlineData("InternalAudit", false)]
    public async Task Only_a_manual_in_force_opens_its_file_from_the_public_page(string kind, bool opens)
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var facilityId = await FacilityAsync(client, ceo);
        var (_, uploaded) = await client.SendFormAsync($"{Documents}/files", new Dictionary<string, string>(), SampleFiles.Pdf, "ar.pdf", ceo);
        var sourceFileArId = uploaded["data"]!["id"]!.GetValue<string>();
        var (_, draft) = await client.SendAsync(HttpMethod.Post, Documents, new { kind, facilityId, sourceFileArId }, ceo);
        var id = draft["data"]!["id"]!.GetValue<string>();

        // A manual's code exists from the draft, and must not open the file before approval.
        if (opens)
            (await client.GetRawAsync($"{Public}/{draft["data"]!["verifyCode"]!.GetValue<string>()}/file?lang=ar")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/submit", new { }, ceo);
        var (_, issued) = await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var page = $"{Public}/{issued["data"]!["verifyCode"]!.GetValue<string>()}";

        var (_, shown) = await client.SendAsync(HttpMethod.Get, page);
        shown["data"]!["hasFileAr"]!.GetValue<bool>().Should().Be(opens);
        shown["data"]!["hasFile"]!.GetValue<bool>().Should().BeFalse();
        var arabic = await client.GetRawAsync($"{page}/file?lang=ar");
        arabic.StatusCode.Should().Be(opens ? HttpStatusCode.OK : HttpStatusCode.NotFound);
        if (opens)
            (await arabic.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken)).Should().Equal(SampleFiles.Pdf);
        (await client.GetRawAsync($"{page}/file?lang=en")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        await client.SendAsync(HttpMethod.Post, $"{Documents}/{id}/withdraw",
            new { reason = "Replaced", twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        (await client.GetRawAsync($"{page}/file?lang=ar")).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task A_draft_is_invisible_to_the_public_page()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var enrollmentId = await EnrollmentAsync(client, officer, "Completed");
        await client.SendAsync(HttpMethod.Post, Documents, new { kind = "ResultsTranscript", enrollmentId }, officer);

        var (status, body) = await client.SendAsync(HttpMethod.Get, $"{Public}/ZZZZZZZZZZ");

        status.Should().Be(HttpStatusCode.NotFound);
        body.ErrorCode().Should().Be("Documents.VerifyNotFound");
    }
}
