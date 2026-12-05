using System.Net;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// R1b: the badges register. Eight conditions with evidence, an approval that cannot be the preparer's, a number
// that survives renewal, and a public page that never says "ISO Certified".
public class BadgeTests
{
    private const string Badges = "/api/v1/badges";
    private const string Facilities = "/api/v1/facilities";
    private const string Public = "/api/v1/public/badges";

    private static async Task<string> SeededFacilityAsync(HttpClient client, string token, string search = "red sea")
    {
        var (_, body) = await client.SendAsync(HttpMethod.Get, $"{Facilities}?search={Uri.EscapeDataString(search)}", token: token);
        return body["data"]!["items"]![0]!["id"]!.GetValue<string>();
    }

    private static async Task<string> DraftAsync(HttpClient client, string officer, string type = "Ims")
    {
        var facilityId = await SeededFacilityAsync(client, officer);
        var (_, draft) = await client.SendAsync(HttpMethod.Post, Badges, new
        {
            facilityId,
            type,
            scope = "Hotel operations",
            scopeAr = "تشغيل الفنادق",
        }, officer);
        return draft["data"]!["id"]!.GetValue<string>();
    }

    private static async Task<string> EvidenceAsync(HttpClient client, string officer)
    {
        var (_, uploaded) = await client.SendFormAsync($"{Badges}/files", new Dictionary<string, string>(), SampleFiles.Pdf, "evidence.pdf", officer);
        return uploaded["data"]!["id"]!.GetValue<string>();
    }

    // The eight conditions of the guide, each with its own evidence, then submitted for approval.
    private static async Task<string> SubmittedBadgeAsync(HttpClient client, string officer, string type = "Ims")
    {
        var id = await DraftAsync(client, officer, type);
        for (var position = 1; position <= 8; position++)
        {
            var fileId = await EvidenceAsync(client, officer);
            await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/conditions/{position}", new { fileId }, officer);
        }
        var (_, submitted) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/submit", new { }, officer);
        return submitted["data"]?["id"]?.GetValue<string>() ?? id;
    }

    private static async Task<(string Access, string Key)> OfficerAsync(HttpClient client) =>
        await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

    [Fact]
    public async Task A_badge_draft_opens_with_the_eight_conditions_and_no_number()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);

        var id = await DraftAsync(client, officer);
        var (status, body) = await client.SendAsync(HttpMethod.Get, $"{Badges}/{id}", token: officer);

        status.Should().Be(HttpStatusCode.OK);
        body["data"]!["status"]!.GetValue<string>().Should().Be("Draft");
        body["data"]!["number"].Should().BeNull();
        var conditions = body["data"]!["conditions"]!.AsArray();
        conditions.Should().HaveCount(8);
        conditions.Select(c => c!["position"]!.GetValue<int>()).Should().BeEquivalentTo(Enumerable.Range(1, 8));
        conditions.Should().OnlyContain(c => c!["isComplete"]!.GetValue<bool>() == false);
        body["data"]!["conditions"]![0]!["title"]!.GetValue<string>().Should().NotBeNullOrWhiteSpace();
    }

    [Fact]
    public async Task Nothing_can_be_submitted_until_all_eight_conditions_have_evidence()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var id = await DraftAsync(client, officer);

        var (early, earlyBody) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/submit", new { }, officer);

        var fileId = await EvidenceAsync(client, officer);
        await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/conditions/1", new { fileId }, officer);
        var (partial, partialBody) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/submit", new { }, officer);

        early.Should().Be(HttpStatusCode.Conflict);
        earlyBody.ErrorCode().Should().Be("Badges.ConditionsIncomplete");
        earlyBody["message"]!.GetValue<string>().Should().Contain("8");
        partial.Should().Be(HttpStatusCode.Conflict);
        partialBody.ErrorCode().Should().Be("Badges.ConditionsIncomplete");
        partialBody["message"]!.GetValue<string>().Should().Contain("7");
    }

    [Fact]
    public async Task The_eight_conditions_then_a_ceo_approval_issue_the_badge()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();

        var id = await SubmittedBadgeAsync(client, officer);
        var (status, body) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);

        status.Should().Be(HttpStatusCode.OK);
        body["data"]!["status"]!.GetValue<string>().Should().Be("Issued");
        body["data"]!["number"]!.GetValue<string>().Should().MatchRegex($@"^BDG-IMS-{DateTime.UtcNow.Year}-\d{{5}}$");
        body["data"]!["verifyCode"]!.GetValue<string>().Should().MatchRegex("^[0-9A-HJKMNP-TV-Z]{10}$");
        body["data"]!["verifyUrl"]!.GetValue<string>().Should().EndWith($"/verify/badge/{body["data"]!["verifyCode"]!.GetValue<string>()}");
        var expires = body["data"]!["expiresAt"]!.GetValue<DateTime>();
        expires.Should().BeCloseTo(DateTime.UtcNow.AddMonths(12), TimeSpan.FromDays(2));
    }

    [Fact]
    public async Task Approval_needs_the_approve_permission_and_a_second_factor()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, officerKey) = await OfficerAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedBadgeAsync(client, officer);

        var (noPermission, _) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/approve",
            new { twoFactorCode = Totp.Now(officerKey) }, officer);
        var (noSecondFactor, _) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/approve", new { }, ceo);

        noPermission.Should().Be(HttpStatusCode.Forbidden);
        noSecondFactor.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task Renewal_keeps_the_number_and_the_qr_and_adds_a_year()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedBadgeAsync(client, officer);
        var (_, issued) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var number = issued["data"]!["number"]!.GetValue<string>();
        var code = issued["data"]!["verifyCode"]!.GetValue<string>();
        var firstExpiry = issued["data"]!["expiresAt"]!.GetValue<DateTime>();

        var (status, renewed) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/renew",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);

        status.Should().Be(HttpStatusCode.OK);
        renewed["data"]!["number"]!.GetValue<string>().Should().Be(number);
        renewed["data"]!["verifyCode"]!.GetValue<string>().Should().Be(code);
        renewed["data"]!["currentVersion"]!.GetValue<int>().Should().Be(2);
        renewed["data"]!["expiresAt"]!.GetValue<DateTime>().Should().BeCloseTo(firstExpiry.AddMonths(12), TimeSpan.FromDays(2));
    }

    [Fact]
    public async Task Suspending_takes_the_badge_off_the_public_page_until_it_is_reinstated()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedBadgeAsync(client, officer);
        var (_, issued) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var code = issued["data"]!["verifyCode"]!.GetValue<string>();

        var (suspendStatus, suspended) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/suspend",
            new { reason = "Complaint under investigation", twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var (_, whileSuspended) = await client.SendAsync(HttpMethod.Get, $"{Public}/{code}");
        var (reinstateStatus, _) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/reinstate", new { }, ceo);
        var (_, afterReinstate) = await client.SendAsync(HttpMethod.Get, $"{Public}/{code}");

        suspendStatus.Should().Be(HttpStatusCode.OK);
        suspended["data"]!["status"]!.GetValue<string>().Should().Be("Suspended");
        whileSuspended["data"]!["status"]!.GetValue<string>().Should().Be("Suspended");
        reinstateStatus.Should().Be(HttpStatusCode.OK);
        afterReinstate["data"]!["status"]!.GetValue<string>().Should().Be("Valid");
    }

    [Fact]
    public async Task Withdrawal_gives_the_facility_fourteen_days_and_the_public_page_shows_it()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedBadgeAsync(client, officer);
        var (_, issued) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var code = issued["data"]!["verifyCode"]!.GetValue<string>();

        var (status, withdrawn) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/withdraw",
            new { reason = "Certification body withdrew the certificate", twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var (_, page) = await client.SendAsync(HttpMethod.Get, $"{Public}/{code}");
        var (confirmStatus, confirmed) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/removal-confirmed", new { }, ceo);

        status.Should().Be(HttpStatusCode.OK);
        withdrawn["data"]!["status"]!.GetValue<string>().Should().Be("Withdrawn");
        withdrawn["data"]!["withdrawalRemovalDueAt"]!.GetValue<DateTime>().Should().BeCloseTo(DateTime.UtcNow.AddDays(14), TimeSpan.FromHours(2));
        page["data"]!["status"]!.GetValue<string>().Should().Be("Withdrawn");
        confirmStatus.Should().Be(HttpStatusCode.OK);
        confirmed["data"]!["removalConfirmedAt"].Should().NotBeNull();
    }

    [Fact]
    public async Task The_public_page_names_the_facility_and_the_standard_and_never_claims_iso_certification()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await OfficerAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var id = await SubmittedBadgeAsync(client, officer);
        var (_, issued) = await client.SendAsync(HttpMethod.Post, $"{Badges}/{id}/approve",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var code = issued["data"]!["verifyCode"]!.GetValue<string>();

        var (status, page) = await client.SendAsync(HttpMethod.Get, $"{Public}/{code}");
        var (missing, missingBody) = await client.SendAsync(HttpMethod.Get, $"{Public}/ZZZZZZZZZZ");

        status.Should().Be(HttpStatusCode.OK);
        page["data"]!["facilityName"]!.GetValue<string>().Should().Be("Red Sea Hospitality Group");
        page["data"]!["number"]!.GetValue<string>().Should().StartWith("BDG-IMS-");
        page["data"]!["field"]!.GetValue<string>().Should().NotBeNullOrWhiteSpace();
        page["data"]!.AsObject().ContainsKey("conditions").Should().BeFalse();
        page["data"]!["disclaimer"]!.GetValue<string>().Should().NotContain("ISO Certified");
        missing.Should().Be(HttpStatusCode.NotFound);
        missingBody.ErrorCode().Should().Be("Badges.VerifyNotFound");
    }
}
