using System.Text.Json.Nodes;
using System.Net;

using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.WebAPI.Helpers;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class CertificateLifecycleTests
{
    private const string Certificates = "/api/v1/certificates";

    [Fact]
    public async Task Approval_reserves_the_serial_and_an_unguessable_verify_code()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedQualificationAsync(client, officer);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);

        status.Should().Be(HttpStatusCode.OK);
        body["data"]!["serial"]!.GetValue<string>().Should().MatchRegex($@"^QLF-004-{DateTime.UtcNow.Year}-\d{{5}}$");
        var code = body["data"]!["verifyCode"]!.GetValue<string>();
        code.Should().MatchRegex("^[0-9A-HJKMNP-TV-Z]{10}$");
        body["data"]!["verifyUrl"]!.GetValue<string>().Should().EndWith($"/verify/{code}");
        body["data"]!["status"]!.GetValue<string>().Should().Be("Issued");
    }

    [Fact]
    public async Task Stats_count_an_approval_in_its_status_its_cairo_month_and_today()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedQualificationAsync(client, officer);
        var (_, before) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/stats", token: ceo);

        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);
        var (status, after) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/stats", token: ceo);

        int Issued(JsonNode b) => b["data"]!["byStatus"]!["Issued"]?.GetValue<int>() ?? 0;
        int ThisYear(JsonNode b) => b["data"]!["issuedThisYear"]!.AsArray().Sum(x => x!.GetValue<int>());
        status.Should().Be(HttpStatusCode.OK);
        Issued(after).Should().Be(Issued(before) + 1);
        ThisYear(after).Should().Be(ThisYear(before) + 1);
        after["data"]!["issuedToday"]!.GetValue<int>().Should().Be(before["data"]!["issuedToday"]!.GetValue<int>() + 1);
        after["data"]!["issuedLastYear"]!.AsArray().Should().HaveCount(12);
    }

    [Fact]
    public async Task Templates_carry_the_arabic_wording_the_certificate_prints_in_any_language()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        client.DefaultRequestHeaders.AcceptLanguage.ParseAdd("en");

        var (status, body) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/templates", token: ceo);

        status.Should().Be(HttpStatusCode.OK);
        var trn = body["data"]!.AsArray().First(t => t!["typeCode"]!.GetValue<string>() == "TRN")!;
        trn["name"]!.GetValue<string>().Should().Be("Training Completion Certificate");
        trn["wording"]!["title"]!.GetValue<string>().Should().Be("شهادة إتمام برنامج تدريبي");
        trn["wording"]!["subject"]!.GetValue<string>().Should().Be("{prog}");
    }

    [Fact]
    public async Task Stats_need_the_certificates_view_permission()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");

        var (status, _) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/stats", token: editor);

        status.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task The_qr_downloads_as_the_design_svg_and_a_png_named_by_serial()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedQualificationAsync(client, officer);

        // The download endpoints stream a file, so they are called directly with the officer's token.
        async Task<HttpResponseMessage> DownloadAsync(string url)
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, url);
            request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", officer);
            return await client.SendAsync(request);
        }

        // The code comes with the draft, so its QR can go into artwork made outside; it has no serial to be named by yet.
        var (_, drafted) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/{id}", token: officer);
        var draft = await DownloadAsync($"{Certificates}/{id}/qr");
        draft.StatusCode.Should().Be(HttpStatusCode.OK);
        draft.Content.Headers.ContentDisposition!.FileName.Should().Be($"{drafted["data"]!["verifyCode"]!.GetValue<string>()}-qr.svg");

        var (_, approved) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);
        var serial = approved["data"]!["serial"]!.GetValue<string>();

        var svg = await DownloadAsync($"{Certificates}/{id}/qr?format=svg");
        svg.StatusCode.Should().Be(HttpStatusCode.OK);
        svg.Content.Headers.ContentType!.MediaType.Should().Be("image/svg+xml");
        svg.Content.Headers.ContentDisposition!.FileName.Should().Be($"{serial}-qr.svg");
        var markup = await svg.Content.ReadAsStringAsync();
        markup.Should().Contain("<svg").And.Contain("width=\"27.66mm\"");

        var png = await DownloadAsync($"{Certificates}/{id}/qr?format=png");
        png.StatusCode.Should().Be(HttpStatusCode.OK);
        png.Content.Headers.ContentType!.MediaType.Should().Be("image/png");
        png.Content.Headers.ContentDisposition!.FileName.Should().Be($"{serial}-qr.png");
    }

    [Fact]
    public async Task The_executive_director_may_approve_what_they_prepared_and_the_record_says_so()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedQualificationAsync(client, ceo);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);

        status.Should().Be(HttpStatusCode.OK);
        body["data"]!["status"]!.GetValue<string>().Should().Be("Issued");
        var approved = body["data"]!["events"]!.AsArray().Single(e => e!["type"]!.GetValue<string>() == "Approved")!;
        approved["note"]!.GetValue<string>().Should().Be("prepared and approved by the same person (executive director)",
            "the history must say the same person did both, not imply a second reviewer");
    }

    [Fact]
    public async Task Whoever_prepared_a_version_cannot_approve_it()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, officerKey) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var officerId = await MyIdAsync(client, officer);
        await Delegate(client, ceo, officerId); // even with the approve permission lent to them
        var id = await SubmittedQualificationAsync(client, officer);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = Totp.Now(officerKey) }, officer);

        status.Should().Be(HttpStatusCode.Forbidden);
        body.ErrorCode().Should().Be("Certificates.SelfApproval");
    }

    [Fact]
    public async Task A_delegate_approves_on_behalf_of_the_ceo_until_the_delegation_ends()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (quality, qualityKey) = await SignInWithTwoFactorAsync(client, "quality@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var ceoId = await MyIdAsync(client, ceo);
        var first = await SubmittedQualificationAsync(client, officer);
        var second = await SubmittedQualificationAsync(client, officer, "Front Office");

        var (before, _) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{first}/approve", new { twoFactorCode = Totp.Now(qualityKey) }, quality);
        var delegationId = await Delegate(client, ceo, await MyIdAsync(client, quality));
        var (during, duringBody) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{first}/approve", new { twoFactorCode = Totp.Now(qualityKey) }, quality);
        await client.SendAsync(HttpMethod.Delete, $"{Certificates}/delegations/{delegationId}", token: ceo);
        var (after, _) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{second}/approve", new { twoFactorCode = Totp.Now(qualityKey) }, quality);

        before.Should().Be(HttpStatusCode.Forbidden);
        during.Should().Be(HttpStatusCode.OK);
        duringBody["data"]!["versions"]![0]!["onBehalfOfId"]!.GetValue<string>().Should().Be(ceoId);
        after.Should().Be(HttpStatusCode.Forbidden, "the lent permission stops as soon as the delegation is ended");
    }

    [Fact]
    public async Task No_draft_for_a_registration_whose_payment_is_not_confirmed()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (_, unpaid) = await client.SendAsync(HttpMethod.Get, "/api/v1/enrollments?paymentStatus=Unpaid&pageSize=1", token: officer);
        var enrollment = unpaid["data"]!["items"]![0]!;

        var (status, body) = await client.SendAsync(HttpMethod.Post, Certificates, new
        {
            templateCode = "TRN",
            personId = enrollment["personId"]!.GetValue<string>(),
            enrollmentId = enrollment["id"]!.GetValue<string>(),
            eligibilityConfirmed = true,
        }, officer);

        status.Should().Be(HttpStatusCode.Conflict);
        body.ErrorCode().Should().Be("Certificates.PaymentNotConfirmed");
    }

    [Fact]
    public async Task Bulk_approval_leaves_out_drafts_with_warnings()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, queue) = await client.SendAsync(HttpMethod.Get, $"{Certificates}/approvals", token: ceo);
        var ids = queue["data"]!["items"]!.AsArray().Select(c => c!["id"]!.GetValue<string>()).ToArray();

        var (status, result) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/bulk-approve", new { certificateIds = ids, twoFactorCode = CeoCode() }, ceo);

        status.Should().Be(HttpStatusCode.OK);
        result["data"]!["approvedCount"]!.GetValue<int>().Should().Be(2);
        result["data"]!["items"]!.AsArray().Should().ContainSingle(i => i!["reasonCode"] != null && i["reasonCode"]!.GetValue<string>() == "Certificates.HasWarnings");
    }

    [Fact]
    public async Task A_correction_keeps_the_serial_and_supersedes_the_earlier_version()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedQualificationAsync(client, officer);
        var (_, issued) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);

        var (noDocument, _) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/corrections",
            new { holderNameAr = "اسم مصحح", reason = "Arabic name typo", supportingDocumentRef = "Memo 77" }, officer);
        var documentId = await UploadDocumentAsync(client, officer);
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/corrections",
            new { holderNameAr = "اسم مصحح", reason = "Arabic name typo", supportingDocumentFileId = documentId, supportingDocumentRef = "Memo 77" }, officer);
        var (_, corrected) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/approve", new { twoFactorCode = CeoCode() }, ceo);

        noDocument.Should().Be(HttpStatusCode.UnprocessableEntity);
        corrected["data"]!["serial"]!.GetValue<string>().Should().Be(issued["data"]!["serial"]!.GetValue<string>());
        corrected["data"]!["verifyCode"]!.GetValue<string>().Should().Be(issued["data"]!["verifyCode"]!.GetValue<string>());
        corrected["data"]!["versions"]!.AsArray().Select(v => v!["state"]!.GetValue<string>()).Should().Equal("Superseded", "Approved");
    }

    [Fact]
    public async Task Suspension_can_be_lifted_but_revocation_is_final()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, key) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (_, issued) = await client.SendAsync(HttpMethod.Get, $"{Certificates}?status=Issued&templateCode=TRN&pageSize=1", token: officer);
        var id = issued["data"]!["items"]![0]!["id"]!.GetValue<string>();

        var (_, suspended) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/suspend", new { reason = "Misuse", note = "Reported misuse", twoFactorCode = Totp.Now(key) }, officer);
        var (_, reinstated) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/reinstate", new { note = "Committee decision", twoFactorCode = Totp.Now(key) }, officer);
        var (_, revoked) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/revoke", new { reason = "MaterialError", note = "Wrong program", twoFactorCode = Totp.Now(key) }, officer);
        var (again, againBody) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/reinstate", new { note = "x", twoFactorCode = Totp.Now(key) }, officer);

        suspended["data"]!["status"]!.GetValue<string>().Should().Be("Suspended");
        reinstated["data"]!["status"]!.GetValue<string>().Should().Be("Issued");
        revoked["data"]!["status"]!.GetValue<string>().Should().Be("Revoked");
        revoked["data"]!["revocationReason"]!.GetValue<string>().Should().Be("MaterialError");
        again.Should().Be(HttpStatusCode.Conflict);
        againBody.ErrorCode().Should().Be("Certificates.NotSuspended");
    }

    [Fact]
    public async Task The_list_derives_expired_and_filters_by_status()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await client.LoginAsync("quality@dev.aiaetar.local"); // certificates.view without 2FA requirement

        var (_, expired) = await client.SendAsync(HttpMethod.Get, $"{Certificates}?status=Expired", token: officer);
        var (_, pending) = await client.SendAsync(HttpMethod.Get, $"{Certificates}?status=PendingApproval", token: officer);
        var (_, corrected) = await client.SendAsync(HttpMethod.Get, $"{Certificates}?correctedOnly=true", token: officer);

        expired["data"]!["items"]!.AsArray().Should().ContainSingle().Which!["status"]!.GetValue<string>().Should().Be("Expired");
        pending["data"]!["totalItems"]!.GetValue<int>().Should().Be(3);
        corrected["data"]!["totalItems"]!.GetValue<int>().Should().Be(1);
    }

    [Fact]
    public async Task The_register_exports_its_filtered_rows_to_excel_with_a_fresh_code_and_an_audit_entry()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (refused, refusedBody) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/export", new { status = "PendingApproval", twoFactorCode = "000000" }, ceo);
        using var file = await client.PostRawAsync($"{Certificates}/export", new { status = "PendingApproval", twoFactorCode = CeoCode() }, ceo);
        var rows = ExcelSheet.Read(await file.Content.ReadAsStreamAsync(TestContext.Current.CancellationToken), 8)!;
        var (_, trail) = await client.SendAsync(HttpMethod.Get, "/api/v1/audit?entity=Certificate&action=Exported", token: ceo);

        refused.Should().Be(HttpStatusCode.BadRequest);
        refusedBody.ErrorCode().Should().Be("Auth.StepUpFailed");
        file.Content.Headers.ContentType!.MediaType.Should().Be(ExcelSheet.ContentType);
        rows[0].Cells[0].Should().Be("Document no.");
        rows.Skip(1).Should().HaveCount(3).And.OnlyContain(r => r.Cells[4] == "Awaiting approval");
        trail["data"]!["items"]!.AsArray().Should().ContainSingle();
    }

    [Fact]
    public async Task Exporting_needs_the_export_permission()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (quality, key) = await SignInWithTwoFactorAsync(client, "quality@dev.aiaetar.local"); // certificates.view, no reports.export

        using var response = await client.PostRawAsync($"{Certificates}/export", new { twoFactorCode = Totp.Now(key) }, quality);

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    internal static async Task<string> UploadDocumentAsync(HttpClient client, string token)
    {
        var (_, uploaded) = await client.SendFormAsync($"{Certificates}/files", new Dictionary<string, string>(), SampleFiles.Pdf, "memo.pdf", token);
        return uploaded["data"]!["id"]!.GetValue<string>();
    }

    internal static string CeoCode() => Totp.Now(MockDataSeeder.DevAuthenticatorKey);

    internal static async Task<string> SubmittedQualificationAsync(HttpClient client, string officer, string field = "Hotel Operations")
    {
        var (_, people) = await client.SendAsync(HttpMethod.Get, "/api/v1/people?role=Staff&pageSize=1", token: officer);
        var personId = people["data"]!["items"]![0]!["id"]!.GetValue<string>();
        var (_, draft) = await client.SendAsync(HttpMethod.Post, Certificates,
            new { templateCode = "QLF", personId, fields = new Dictionary<string, string> { ["field"] = field }, eligibilityConfirmed = true }, officer);
        var id = draft["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Post, $"{Certificates}/{id}/submit", token: officer);
        return id;
    }

    private static async Task<string> Delegate(HttpClient client, string ceo, string delegateId)
    {
        var (_, body) = await client.SendAsync(HttpMethod.Post, $"{Certificates}/delegations", new
        {
            delegateUserId = delegateId,
            startsAt = DateTime.UtcNow.AddMinutes(-5),
            endsAt = DateTime.UtcNow.AddDays(3),
        }, ceo);
        return body["data"]!["id"]!.GetValue<string>();
    }

    private static async Task<string> MyIdAsync(HttpClient client, string access)
    {
        var (_, me) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: access);
        return me["data"]!["id"]!.GetValue<string>();
    }

    // Seeded accounts other than the CEO have no 2FA; enrol them so they get a multi-factor session.
    internal static async Task<(string Access, string Key)> SignInWithTwoFactorAsync(HttpClient client, string email)
    {
        var (access, _) = await client.LoginAsync(email);
        var (_, setup) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/2fa/setup", token: access);
        var key = setup["data"]!["sharedKey"]!.GetValue<string>();
        var (_, enabled) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/2fa/enable", new { code = Totp.Now(key) }, access);
        return (enabled["data"]!["tokens"]!["accessToken"]!.GetValue<string>(), key);
    }
}
