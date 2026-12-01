using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class AuditTests
{
    private const string Audit = "/api/v1/audit";

    [Fact]
    public async Task An_edit_records_who_from_where_and_only_the_fields_that_changed()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, people) = await client.SendAsync(HttpMethod.Get, "/api/v1/people?role=Staff&pageSize=1", token: officer);
        var (_, draft) = await client.SendAsync(HttpMethod.Post, "/api/v1/certificates", new
        {
            templateCode = "QLF",
            personId = people["data"]!["items"]![0]!["id"]!.GetValue<string>(),
            fields = new Dictionary<string, string> { ["field"] = "Hotel Operations" },
        }, officer);
        var id = draft["data"]!["id"]!.GetValue<string>();

        await client.SendAsync(HttpMethod.Put, $"/api/v1/certificates/{id}",
            new { fields = new Dictionary<string, string> { ["field"] = "Front Office" }, eligibilityConfirmed = true }, officer);
        var (_, created) = await client.SendAsync(HttpMethod.Get, $"{Audit}?entity=Certificate&entityId={id}", token: ceo);
        var (_, edits) = await client.SendAsync(HttpMethod.Get, $"{Audit}?entity=CertificateVersion&action=Updated&pageSize=1", token: ceo);

        var creation = created["data"]!["items"]!.AsArray().Single(e => e!["action"]!.GetValue<string>() == "Created")!;
        creation["actorName"]!.GetValue<string>().Should().Be("Certificates Officer", "names come in the request's language (English here)");
        creation["ipAddress"]!.GetValue<string>().Should().Be("10.1.2.3");
        var edit = edits["data"]!["items"]![0]!;
        var changes = edit["changes"]!.AsObject();
        changes.Select(c => c.Key).Should().Contain(["fields", "eligibilityConfirmed"])
            .And.NotContain(["holderName", "updatedAt", "state"], "unchanged fields and noise stay out");
        changes["fields"]![0]!.GetValue<string>().Should().Contain("Hotel Operations");
        changes["fields"]![1]!.GetValue<string>().Should().Contain("Front Office");
        changes["eligibilityConfirmed"]!.AsArray().Select(v => v!.GetValue<string>()).Should().Equal("false", "true");
        edit["operationId"]!.GetValue<string>().Should().NotBeNullOrEmpty();
    }

    [Fact]
    public async Task Sensitive_values_are_recorded_as_changed_but_never_shown()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (staff, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, person) = await client.SendAsync(HttpMethod.Post, "/api/v1/people", new
        {
            fullName = "Audit Subject",
            fullNameAr = "موضوع التدقيق",
            idDocumentType = "Passport",
            idNumber = "AUD123456",
            nationality = "JO",
            phone = "+962790000555",
            email = "audit.subject@example.com",
            roles = new[] { new { role = "Trainee" } },
        }, staff);
        var personId = person["data"]!["id"]!.GetValue<string>();

        await client.SendAsync(HttpMethod.Post, $"/api/v1/people/{personId}/reveal", token: ceo);
        var (_, trail) = await client.SendAsync(HttpMethod.Get, $"{Audit}?entity=Person&entityId={personId}", token: ceo);

        var text = trail.ToJsonString();
        text.Should().NotContain("AUD123456").And.NotContain("962790000555");
        var created = trail["data"]!["items"]!.AsArray().Single(e => e!["action"]!.GetValue<string>() == "Created")!["changes"]!;
        created["idNumber"]![1]!.GetValue<string>().Should().Be("•••");
        created["idNumberHash"]![1]!.GetValue<string>().Should().Be("•••");
        created["phone"]![1]!.GetValue<string>().Should().Be("•••");
        created["fullName"]![1]!.GetValue<string>().Should().Be("Audit Subject");
        trail["data"]!["items"]!.AsArray().Should().Contain(e => e!["action"]!.GetValue<string>() == "SensitiveDataRevealed");
    }

    [Fact]
    public async Task Sign_ins_are_recorded_successful_or_not()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login", new { email = "nobody@example.com", password = "Wrong-Password-1" });
        await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login", new { email = "editor@dev.aiaetar.local", password = "Wrong-Password-1" });
        var (ceo, _) = await client.LoginCeoAsync();

        var (_, failed) = await client.SendAsync(HttpMethod.Get, $"{Audit}?action=SignInFailed&from={DateTime.UtcNow:yyyy-MM-dd}", token: ceo);
        var (_, succeeded) = await client.SendAsync(HttpMethod.Get, $"{Audit}?action=SignedIn&pageSize=1", token: ceo);

        var reasons = failed["data"]!["items"]!.AsArray().Select(e => e!["changes"]!["reason"]![1]!.GetValue<string>()).ToList();
        reasons.Should().Contain(["unknown email", "wrong password"]);
        failed["data"]!["items"]!.AsArray().Should().Contain(e => e!["changes"]!["email"] != null && e["changes"]!["email"]![1]!.GetValue<string>() == "nobody@example.com");
        var signIn = succeeded["data"]!["items"]![0]!;
        signIn["actorName"]!.GetValue<string>().Should().Be("Dr. Farhat");
        signIn["changes"]!["level"]![1]!.GetValue<string>().Should().Be("MultiFactor");
    }

    [Fact]
    public async Task A_bulk_approval_is_one_operation_in_the_trail()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, queue) = await client.SendAsync(HttpMethod.Get, "/api/v1/certificates/approvals", token: ceo);
        var ids = queue["data"]!["items"]!.AsArray().Select(c => c!["id"]!.GetValue<string>()).ToArray();

        await client.SendAsync(HttpMethod.Post, "/api/v1/certificates/bulk-approve", new { certificateIds = ids, twoFactorCode = CeoCode() }, ceo);
        var (_, updates) = await client.SendAsync(HttpMethod.Get, $"{Audit}?entity=Certificate&action=Updated&pageSize=10", token: ceo);
        var operation = updates["data"]!["items"]![0]!["operationId"]!.GetValue<string>();
        var (_, sameOperation) = await client.SendAsync(HttpMethod.Get, $"{Audit}?operationId={Uri.EscapeDataString(operation)}&entity=Certificate", token: ceo);

        sameOperation["data"]!["items"]!.AsArray().Select(e => e!["entityId"]!.GetValue<string>()).Distinct().Should().HaveCount(2, "the two clean drafts were approved together");
    }

    [Fact]
    public async Task Only_audit_view_holders_can_read_the_trail()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");
        var (quality, _) = await SignInWithTwoFactorAsync(client, "quality@dev.aiaetar.local");

        var (denied, _) = await client.SendAsync(HttpMethod.Get, Audit, token: editor);
        var (allowed, body) = await client.SendAsync(HttpMethod.Get, $"{Audit}?pageSize=5", token: quality);

        denied.Should().Be(HttpStatusCode.Forbidden);
        allowed.Should().Be(HttpStatusCode.OK);
        body["data"]!["totalItems"]!.GetValue<int>().Should().BeGreaterThan(100, "seeding itself is in the trail");
    }
}
