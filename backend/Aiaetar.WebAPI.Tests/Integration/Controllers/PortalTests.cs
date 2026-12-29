using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.Data.Contexts;
using Aiaetar.Services.Services.ManualService;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// The facility portal: what each of the four roles may do, that no facility reaches another's rows, and the round trip
// of everything a facility sends to the institute.
public class PortalTests
{
    private const string Portal = "/api/v1/portal";
    private const string Staff = "quality@dev.aiaetar.local";
    private static readonly Dictionary<string, string> NoFields = [];

    private static Task<(HttpStatusCode Status, JsonNode Body)> Get(HttpClient client, string url, string token) =>
        client.SendAsync(HttpMethod.Get, url, null, token);

    private static async Task<string> TokenAsync(HttpClient client, string account) =>
        (await client.LoginAsync(account.Contains('@') ? account : $"{account}@dev.aiaetar.local")).Access;

    private static string Id(JsonNode? node) => node!["id"]!.GetValue<string>();

    private static JsonNode Finding(JsonNode body, string ending) =>
        body["data"]!.AsArray().Single(f => f!["number"]!.GetValue<string>().EndsWith(ending))!;

    [Fact]
    public async Task Each_role_opens_only_its_own_pages()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        var client = factory.CreateClient();
        string[] pages = ["home", "findings", "readiness", "badges", "requests", "activity", "facility", "payments", "users", "documents", "training", "manual"];
        var allowed = new Dictionary<string, string[]>
        {
            ["facility-gm"] = pages,
            ["facility-quality"] = [.. pages.Except(["payments", "users"])],
            ["facility-head"] = ["home", "findings", "documents", "training", "manual"],
            ["facility-employee"] = ["documents", "training", "manual"],
            [Staff] = [],
        };

        foreach (var (account, mine) in allowed)
        {
            var token = await TokenAsync(client, account);
            foreach (var page in pages)
            {
                var (status, _) = await Get(client, $"{Portal}/{page}", token);
                status.Should().Be(mine.Contains(page) ? HttpStatusCode.OK : HttpStatusCode.Forbidden, $"{account} on {page}");
            }
        }
    }

    [Fact]
    public async Task The_general_manager_decides_what_a_role_and_a_person_open()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        var client = factory.CreateClient();
        var (gm, quality, head, employee) = (await TokenAsync(client, "facility-gm"), await TokenAsync(client, "facility-quality"), await TokenAsync(client, "facility-head"), await TokenAsync(client, "facility-employee"));
        var users = (await Get(client, $"{Portal}/users", gm)).Body["data"]!.AsArray();
        string UserId(string account) => Id(users.Single(u => u!["email"]!.GetValue<string>() == $"{account}@dev.aiaetar.local")!);
        async Task<HttpStatusCode> Status(string page, string token) => (await Get(client, $"{Portal}/{page}", token)).Status;
        Task<(HttpStatusCode Status, JsonNode Body)> Roles(Dictionary<string, string[]> roles, string token) => client.SendAsync(HttpMethod.Put, $"{Portal}/access", new { roles }, token);
        Task<(HttpStatusCode Status, JsonNode Body)> Person(string account, string[]? sections, string token) =>
            client.SendAsync(HttpMethod.Put, $"{Portal}/users/{UserId(account)}/access", new { sections }, token);

        // Only the general manager, never the users section, never an empty portal, never one role without the others.
        string[] some = ["assistant"];
        (await Roles(new() { ["QualityManager"] = some, ["DepartmentHead"] = some, ["Employee"] = some }, quality)).Status.Should().Be(HttpStatusCode.Forbidden);
        (await Person("facility-quality", ["payments"], quality)).Status.Should().Be(HttpStatusCode.Forbidden);
        (await Roles(new() { ["QualityManager"] = ["users"], ["DepartmentHead"] = some, ["Employee"] = some }, gm)).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await Roles(new() { ["QualityManager"] = some, ["DepartmentHead"] = [], ["Employee"] = some }, gm)).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await Roles(new() { ["QualityManager"] = some }, gm)).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await Person("facility-quality", ["users"], gm)).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await Person("facility-gm", some, gm)).Status.Should().Be(HttpStatusCode.Forbidden);

        // A role: the change counts on the next request, and home stops telling what the closed sections hold.
        var (saved, access) = await Roles(new() { ["QualityManager"] = ["home", "payments"], ["DepartmentHead"] = ["home", "findings", "training", "requests"], ["Employee"] = ["assistant", "guides", "training"] }, gm);
        saved.Should().Be(HttpStatusCode.OK, access.ToJsonString());
        (await Status("payments", quality)).Should().Be(HttpStatusCode.OK);
        (await Status("readiness", quality)).Should().Be(HttpStatusCode.Forbidden);
        (await Status("requests", head)).Should().Be(HttpStatusCode.OK);
        (await Status("manual", head)).Should().Be(HttpStatusCode.Forbidden, "neither the guides nor the assistant is open");
        var home = (await Get(client, $"{Portal}/home", quality)).Body["data"]!;
        home["assessment"].Should().BeNull();
        home["trend"]!.AsArray().Should().BeEmpty();
        home["openFindings"]!.GetValue<int>().Should().Be(0);
        home["openRequests"].Should().BeNull();
        home["amountDue"].Should().NotBeNull();

        // A person: their own sections win over the role's, but the data is still cut to their department and themselves.
        (await Person("facility-employee", ["home", "findings", "training"], gm)).Status.Should().Be(HttpStatusCode.OK);
        (await Status("documents", employee)).Should().Be(HttpStatusCode.Forbidden);
        var ofDepartment = (await Get(client, $"{Portal}/findings", head)).Body["data"]!.AsArray().Select(f => Id(f!));
        var ofEmployee = (await Get(client, $"{Portal}/findings", employee)).Body["data"]!.AsArray();
        ofEmployee.Should().NotBeEmpty();
        ofEmployee.Select(f => Id(f!)).Should().BeEquivalentTo(ofDepartment, "both work in Safety");
        (await client.SendAsync(HttpMethod.Put, $"{Portal}/findings/{Id(ofEmployee[0]!)}/department", new { departmentId = (string?)null }, employee)).Status.Should().Be(HttpStatusCode.Forbidden);
        var (_, me) = await Get(client, "/api/v1/auth/me", employee);
        me["data"]!["portal"]!["sections"]!.AsArray().Select(s => s!.GetValue<string>()).Should().Equal("home", "findings", "training");
        var (_, list) = await Get(client, $"{Portal}/users", gm);
        list["data"]!.AsArray().Single(u => Id(u!) == UserId("facility-employee"))!["ownSections"]!.GetValue<bool>().Should().BeTrue();

        // Back to the role, by hand or by moving to another one; another facility never saw any of it.
        (await Person("facility-employee", null, gm)).Status.Should().Be(HttpStatusCode.OK);
        (await Status("findings", employee)).Should().Be(HttpStatusCode.Forbidden);
        await Person("facility-quality", ["payments"], gm);
        await client.SendAsync(HttpMethod.Put, $"{Portal}/users/{UserId("facility-quality")}", new { role = "Employee", isActive = true }, gm);
        (await Status("payments", quality)).Should().Be(HttpStatusCode.Forbidden);
        var nile = await TokenAsync(client, "nile-gm");
        (await Get(client, $"{Portal}/access", nile)).Body["data"]!["roles"]!["QualityManager"]!.AsArray().Count.Should().Be(10);
        (await client.SendAsync(HttpMethod.Put, $"{Portal}/users/{UserId("facility-head")}/access", new { sections = some }, nile)).Status.Should().Be(HttpStatusCode.NotFound);
        (await Get(client, $"{Portal}/activity", gm)).Body.ToJsonString().Should().Contain("access.roles").And.Contain("access.user");
    }

    [Fact]
    public async Task A_facility_account_is_not_staff()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        var client = factory.CreateClient();
        var token = await TokenAsync(client, "facility-gm");

        foreach (var url in new[] { "facilities", "findings", "users", "people", "cohorts", "facility-requests", $"files/{Guid.NewGuid()}" })
            (await Get(client, $"/api/v1/{url}", token)).Status.Should().Be(HttpStatusCode.Forbidden, url);
        var (_, me) = await Get(client, "/api/v1/auth/me", token);
        me["data"]!["permissions"]!.AsArray().Should().BeEmpty();
        me["data"]!["portal"]!["role"]!.GetValue<string>().Should().Be("GeneralManager");
        me["data"]!["testEnvironmentAvailable"]!.GetValue<bool>().Should().BeFalse();

        var (test, _) = await client.SendAsync(HttpMethod.Get, $"{Portal}/home", null, token, new Dictionary<string, string> { [DataEnvironment.Header] = DataEnvironment.Test });
        test.Should().Be(HttpStatusCode.BadRequest, "the test database is for staff");

        var (_, staff) = await Get(client, "/api/v1/users?pageSize=100", (await client.LoginCeoAsync()).Access);
        staff["data"]!["items"]!.ToJsonString().Should().NotContain("facility-gm", "facility accounts are managed from the facility");
    }

    [Fact]
    public async Task One_facility_never_reaches_another()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        var client = factory.CreateClient();
        var (redSea, nile) = (await TokenAsync(client, "facility-gm"), await TokenAsync(client, "nile-gm"));
        var finding = Id(Finding((await Get(client, $"{Portal}/findings", redSea)).Body, "9001"));
        var badge = Id((await Get(client, $"{Portal}/badges", redSea)).Body["data"]!["badges"]![0]);
        var cohort = (await Get(client, $"{Portal}/payments", redSea)).Body["data"]!["payments"]!.AsArray().Single(p => p!["state"]!.GetValue<string>() == "Due")!["cohortId"]!.GetValue<string>();
        var trainee = Id((await Get(client, $"{Portal}/training", redSea)).Body["data"]!["trainees"]![0]);
        var user = Id((await Get(client, $"{Portal}/users", redSea)).Body["data"]![0]);
        var department = Id((await Get(client, $"{Portal}/departments", redSea)).Body["data"]![0]);
        var fix = new Dictionary<string, string> { ["resolution"] = "x", ["reference"] = "x" };

        (await client.SendFormAsync($"{Portal}/findings/{finding}/resolve", fix, SampleFiles.Pdf, "a.pdf", nile)).Status.Should().Be(HttpStatusCode.NotFound);
        (await client.SendFormAsync($"{Portal}/badges/{badge}/conditions/2", NoFields, SampleFiles.Pdf, "a.pdf", nile)).Status.Should().Be(HttpStatusCode.NotFound);
        (await client.SendFormAsync($"{Portal}/payments/{cohort}/receipt", fix, SampleFiles.Pdf, "a.pdf", nile)).Status.Should().Be(HttpStatusCode.NotFound);
        (await client.SendAsync(HttpMethod.Put, $"{Portal}/training/{trainee}/department", new { }, nile)).Status.Should().Be(HttpStatusCode.NotFound);
        (await client.SendAsync(HttpMethod.Put, $"{Portal}/users/{user}", new { role = "Employee", isActive = false }, nile)).Status.Should().Be(HttpStatusCode.NotFound);
        (await client.SendAsync(HttpMethod.Delete, $"{Portal}/departments/{department}", null, nile)).Status.Should().Be(HttpStatusCode.NotFound);

        var (_, own) = await Get(client, $"{Portal}/findings", nile);
        own["data"]!.AsArray().Select(f => f!["number"]!.GetValue<string>()).Should().ContainSingle("the other one belongs to an assessment that is not approved yet")
            .Which.Should().EndWith("0004");
        // A department of another facility is refused as an assignment too.
        (await client.SendAsync(HttpMethod.Put, $"{Portal}/findings/{Id(own["data"]![0])}/department", new { departmentId = department }, nile))
            .Status.Should().Be(HttpStatusCode.BadRequest);
        (await Get(client, $"{Portal}/requests", nile)).Body["data"]!["items"]!.AsArray().Should().ContainSingle();
    }

    [Fact]
    public async Task A_head_sees_and_answers_only_their_department_and_an_employee_only_their_own_training()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        var client = factory.CreateClient();
        var (quality, head) = (await TokenAsync(client, "facility-quality"), await TokenAsync(client, "facility-head"));
        var (_, all) = await Get(client, $"{Portal}/findings", quality);
        var (_, mine) = await Get(client, $"{Portal}/findings", head);
        var free = Id(Finding(all, "9003"));
        var fix = new Dictionary<string, string> { ["resolution"] = "تم وضع البطاقات" };

        mine["data"]!.AsArray().Should().OnlyContain(f => f!["departmentId"]!.GetValue<string>() == mine["data"]![0]!["departmentId"]!.GetValue<string>())
            .And.HaveCountLessThan(all["data"]!.AsArray().Count);
        (await client.SendFormAsync($"{Portal}/findings/{free}/resolve", fix, SampleFiles.Pdf, "a.pdf", head)).Status.Should().Be(HttpStatusCode.NotFound);

        var department = mine["data"]![0]!["departmentId"]!.GetValue<string>();
        (await client.SendAsync(HttpMethod.Put, $"{Portal}/findings/{free}/department", new { departmentId = department, note = "بسرعة" }, quality)).Status.Should().Be(HttpStatusCode.OK);
        var (sent, resolved) = await client.SendFormAsync($"{Portal}/findings/{free}/resolve", fix, SampleFiles.Pdf, "a.pdf", head);
        sent.Should().Be(HttpStatusCode.OK, resolved.ToJsonString());
        resolved["data"]!["status"]!.GetValue<string>().Should().Be("AwaitingVerification");
        (await client.GetRawAsync($"{Portal}/findings/{free}/file", head)).StatusCode.Should().Be(HttpStatusCode.OK);

        var (_, training) = await Get(client, $"{Portal}/training", await TokenAsync(client, "facility-employee"));
        training["data"]!["trainees"]!.AsArray().Should().ContainSingle();
        (await Get(client, $"{Portal}/training", quality)).Body["data"]!["trainees"]!.AsArray().Count.Should().BeGreaterThan(1);

        // The institute sees the fix and who it was assigned to, and the log says who did what.
        var (_, institute) = await Get(client, $"/api/v1/findings/{free}", await TokenAsync(client, Staff));
        institute["data"]!["department"]!.GetValue<string>().Should().NotBeEmpty();
        var (_, log) = await Get(client, $"{Portal}/activity", quality);
        log["data"]!["items"]!.AsArray().Take(2).Select(a => a!["type"]!.GetValue<string>()).Should().Equal("finding.resolved", "finding.assigned");
    }

    [Fact]
    public async Task A_receipt_goes_to_the_institute_comes_back_with_a_reason_and_is_confirmed()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        var client = factory.CreateClient();
        var gm = await TokenAsync(client, "facility-gm");
        var ceo = (await client.LoginCeoAsync()).Access;
        async Task<JsonNode> PaymentAsync() => (await Get(client, $"{Portal}/payments", gm)).Body["data"]!["payments"]!.AsArray().Single(p => p!["amount"]!.GetValue<decimal>() == 45000)!;
        var id = (await PaymentAsync())["cohortId"]!.GetValue<string>();
        (await Get(client, $"{Portal}/home", gm)).Body["data"]!["amountDue"]!.GetValue<decimal>().Should().Be(45000);

        (await client.SendFormAsync($"{Portal}/payments/{id}/receipt", NoFields, SampleFiles.Pdf, "a.pdf", gm)).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        var fields = new Dictionary<string, string> { ["reference"] = "TRF-1" };
        (await client.SendFormAsync($"{Portal}/payments/{id}/receipt", fields, SampleFiles.Pdf, "a.pdf", gm)).Status.Should().Be(HttpStatusCode.OK);
        (await PaymentAsync())["state"]!.GetValue<string>().Should().Be("Sent");
        var (_, cohort) = await Get(client, $"/api/v1/cohorts/{id}", ceo);
        (await client.GetRawAsync($"/api/v1/files/{cohort["data"]!["contractReceiptFileId"]!.GetValue<string>()}", ceo)).StatusCode.Should().Be(HttpStatusCode.OK);

        async Task<int> WaitingAsync() => (await Get(client, "/api/v1/cohorts?receiptWaiting=true", ceo)).Body["data"]!["totalItems"]!.GetValue<int>();
        (await WaitingAsync()).Should().Be(1);

        (await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{id}/contract-receipt/reject", new { reason = "المبلغ غير واضح" }, ceo)).Status.Should().Be(HttpStatusCode.OK);
        var back = await PaymentAsync();
        (await WaitingAsync()).Should().Be(0);
        back["state"]!.GetValue<string>().Should().Be("Due");
        back["rejection"]!.GetValue<string>().Should().Be("المبلغ غير واضح");

        await client.SendFormAsync($"{Portal}/payments/{id}/receipt", fields, SampleFiles.Pdf, "a.pdf", gm);
        (await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{id}/contract-payment/confirm", new { paymentRef = "TRF-1", twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo))
            .Status.Should().Be(HttpStatusCode.OK);
        (await PaymentAsync())["state"]!.GetValue<string>().Should().Be("Paid");
        (await client.SendFormAsync($"{Portal}/payments/{id}/receipt", fields, SampleFiles.Pdf, "a.pdf", gm)).Status.Should().Be(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task An_unlinked_cohort_joins_a_portal_and_never_carries_one_facilitys_receipt_to_another()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        var client = factory.CreateClient();
        var (redSea, nile, staff) = (await TokenAsync(client, "facility-gm"), await TokenAsync(client, "nile-gm"), (await client.LoginCeoAsync()).Access);
        var receipt = new Dictionary<string, string> { ["reference"] = "TRF-9" };
        async Task<JsonArray> ListAsync(string linked) => (await Get(client, $"/api/v1/cohorts?linked={linked}", staff)).Body["data"]!["items"]!.AsArray();
        async Task<int> PaymentsAsync(string token) => (await Get(client, $"{Portal}/payments", token)).Body["data"]!["payments"]!.AsArray().Count;
        async Task<string> FacilityAsync(string token) => (await Get(client, $"{Portal}/facility", token)).Body["data"]!["name"]!.GetValue<string>();
        var facilities = (await Get(client, "/api/v1/facilities?pageSize=100", staff)).Body["data"]!["items"]!.AsArray();
        async Task<string> FacilityIdAsync(string token) { var name = await FacilityAsync(token); return Id(facilities.Single(f => f!["name"]!.GetValue<string>() == name)); }
        var (redSeaId, nileId) = (await FacilityIdAsync(redSea), await FacilityIdAsync(nile));
        Task<(HttpStatusCode Status, JsonNode Body)> LinkAsync(string cohortId, string? facilityId, string token) =>
            client.SendAsync(HttpMethod.Put, $"/api/v1/cohorts/{cohortId}/facility", new { facilityId }, token);

        var id = Id((await ListAsync("false")).Should().ContainSingle().Subject);
        (await ListAsync("true")).Should().HaveCount(2).And.OnlyContain(c => c!["facilityId"] != null);
        var (before, redSeaBefore) = (await PaymentsAsync(nile), await PaymentsAsync(redSea));

        (await LinkAsync(id, nileId, nile)).Status.Should().Be(HttpStatusCode.Forbidden);
        (await LinkAsync(id, Guid.NewGuid().ToString(), staff)).Status.Should().Be(HttpStatusCode.BadRequest);
        var open = (await Get(client, "/api/v1/cohorts?type=Open", staff)).Body["data"]!["items"]![0];
        (await LinkAsync(Id(open), nileId, staff)).Status.Should().Be(HttpStatusCode.BadRequest);

        var (linked, body) = await LinkAsync(id, nileId, staff);
        linked.Should().Be(HttpStatusCode.OK, body.ToJsonString());
        (await PaymentsAsync(nile)).Should().Be(before + 1);
        (await ListAsync("false")).Should().BeEmpty();

        // The wrong facility was chosen: it moves while nothing was sent, and stays once a receipt is.
        (await LinkAsync(id, redSeaId, staff)).Status.Should().Be(HttpStatusCode.OK);
        (await PaymentsAsync(nile)).Should().Be(before);
        (await PaymentsAsync(redSea)).Should().Be(redSeaBefore + 1);
        (await client.SendFormAsync($"{Portal}/payments/{id}/receipt", receipt, SampleFiles.Pdf, "a.pdf", redSea)).Status.Should().Be(HttpStatusCode.OK);
        var (refused, why) = await LinkAsync(id, nileId, staff);
        refused.Should().Be(HttpStatusCode.Conflict);
        why["errorCode"]!.GetValue<string>().Should().Be("Cohorts.HasFacilityReceipt");

        // Sent back, the cohort is free again and the note to the first facility does not follow it.
        (await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{id}/contract-receipt/reject", new { reason = "غلط" }, staff)).Status.Should().Be(HttpStatusCode.OK);
        (await LinkAsync(id, nileId, staff)).Status.Should().Be(HttpStatusCode.OK);
        (await Get(client, $"{Portal}/payments", nile)).Body["data"]!["payments"]!.AsArray().Single(p => p!["cohortId"]!.GetValue<string>() == id)!["rejection"].Should().BeNull();

        // The departments of the facility it leaves do not follow the trainees either.
        var trained = (await Get(client, $"{Portal}/training", redSea)).Body["data"]!["trainees"]!.AsArray().First(e => e!["departmentId"] is not null)!["cohortId"]!.GetValue<string>();
        (await LinkAsync(trained, nileId, staff)).Status.Should().Be(HttpStatusCode.OK);
        (await Get(client, $"{Portal}/training", nile)).Body["data"]!["trainees"]!.AsArray().Where(e => e!["cohortId"]!.GetValue<string>() == trained)
            .Should().NotBeEmpty().And.OnlyContain(e => e!["departmentId"] == null);

        (await LinkAsync(id, null, staff)).Body["data"]!["facilityName"]!.GetValue<string>().Should().NotBeEmpty("an unlinked cohort keeps the name it prints");
        (await ListAsync("false")).Should().ContainSingle();
    }

    [Fact]
    public async Task Badge_evidence_waits_until_the_institute_accepts_that_very_file()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        var client = factory.CreateClient();
        var quality = await TokenAsync(client, "facility-quality");
        var staff = (await client.LoginCeoAsync()).Access;
        async Task<JsonNode> BadgeAsync() => (await Get(client, $"{Portal}/badges", quality)).Body["data"]!["badges"]![0]!;
        string State(JsonNode badge, int position) => badge["conditions"]![position - 1]!["state"]!.GetValue<string>();
        var badge = await BadgeAsync();
        var id = Id(badge);
        State(badge, 1).Should().Be("Accepted", "it was renewed inside the renewal window");
        State(badge, 2).Should().Be("Missing", "last year's evidence does not renew the badge");

        (await client.SendFormAsync($"{Portal}/badges/{id}/conditions/2", NoFields, SampleFiles.Pdf, "a.pdf", quality)).Status.Should().Be(HttpStatusCode.OK);
        State(await BadgeAsync(), 2).Should().Be("Sent");
        var (_, details) = await Get(client, $"/api/v1/badges/{id}", staff);
        var file = details["data"]!["conditions"]![1]!["submittedFileId"]!.GetValue<string>();

        (await client.SendAsync(HttpMethod.Post, $"/api/v1/badges/{id}/conditions/3", new { fileId = file }, staff)).Status.Should().Be(HttpStatusCode.Conflict);
        var (accepted, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/badges/{id}/conditions/2", new { fileId = file }, staff);
        accepted.Should().Be(HttpStatusCode.OK, body.ToJsonString());
        State(await BadgeAsync(), 2).Should().Be("Accepted");
    }

    [Fact]
    public async Task A_request_gets_a_number_reaches_the_institute_and_comes_back_answered()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        var client = factory.CreateClient();
        var gm = await TokenAsync(client, "oasis-gm");
        var ceo = (await client.LoginCeoAsync()).Access;

        var (sent, request) = await client.SendAsync(HttpMethod.Post, $"{Portal}/requests", new { kind = "Question", title = "سؤال" }, gm);
        var (_, waiting) = await Get(client, "/api/v1/facility-requests?status=Received", ceo);
        var url = $"/api/v1/facility-requests/{Id(request["data"])}";
        var (silent, _) = await client.SendAsync(HttpMethod.Put, url, new { status = "Done" }, ceo);
        await client.SendAsync(HttpMethod.Put, url, new { status = "Done", reply = "الرد" }, ceo);
        var (_, mine) = await Get(client, $"{Portal}/requests", gm);
        var (_, bell) = await Get(client, "/api/v1/notifications/in-app?pageSize=50", ceo);

        sent.Should().Be(HttpStatusCode.Created, request.ToJsonString());
        request["data"]!["number"]!.GetValue<string>().Should().Be($"REQ-{DateTime.UtcNow.Year}-0005");
        waiting["data"]!["items"]!.ToJsonString().Should().Contain(Id(request["data"]));
        silent.Should().Be(HttpStatusCode.UnprocessableEntity, "a closed request needs an answer");
        mine["data"]!["items"]!.AsArray().Should().ContainSingle().Which!["reply"]!.GetValue<string>().Should().Be("الرد");
        bell.ToJsonString().Should().Contain("facility.request-received");
    }

    [Fact]
    public async Task The_owner_manages_accounts_but_not_owners_and_a_stopped_account_is_out_at_once()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        var client = factory.CreateClient();
        var (gm, head, ceo) = (await TokenAsync(client, "facility-gm"), await TokenAsync(client, "facility-head"), (await client.LoginCeoAsync()).Access);
        var (_, users) = await Get(client, $"{Portal}/users", gm);
        JsonNode User(string email) => users["data"]!.AsArray().Single(u => u!["email"]!.GetValue<string>() == $"{email}@dev.aiaetar.local")!;
        object Account(string role, string email = "new@facility.example") => new { name = "Sample", email, role, preferredLanguage = "ar" };

        (await client.SendAsync(HttpMethod.Post, $"{Portal}/users", Account("GeneralManager"), gm)).Body.ErrorCode().Should().Be("FacilityAccounts.OwnerByInstitute");
        (await client.SendAsync(HttpMethod.Post, $"{Portal}/users", Account("DepartmentHead"), gm)).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await client.SendAsync(HttpMethod.Post, $"{Portal}/users", Account("Employee", Staff), gm)).Status.Should().Be(HttpStatusCode.Conflict);
        var (created, account) = await client.SendAsync(HttpMethod.Post, $"{Portal}/users", Account("Employee"), gm);
        created.Should().Be(HttpStatusCode.Created, account.ToJsonString());
        account["data"]!["invited"]!.GetValue<bool>().Should().BeTrue();
        (await client.SendAsync(HttpMethod.Put, $"{Portal}/users/{Id(User("facility-gm"))}", new { role = "Employee", isActive = false }, gm)).Status.Should().Be(HttpStatusCode.Forbidden);

        (await client.SendAsync(HttpMethod.Put, $"{Portal}/users/{Id(User("facility-head"))}", new { role = "Employee", isActive = false }, gm)).Status.Should().Be(HttpStatusCode.OK);
        (await Get(client, $"{Portal}/manual", head)).Status.Should().BeOneOf([HttpStatusCode.Forbidden, HttpStatusCode.Unauthorized], "their access token is still inside its fifteen minutes");

        // Staff screens cannot reach a facility account by its id, and retiring the facility closes its portal.
        (await Get(client, $"/api/v1/users/{Id(User("facility-gm"))}", ceo)).Status.Should().Be(HttpStatusCode.NotFound);
        var facility = (await Get(client, "/api/v1/facilities?search=red%20sea", ceo)).Body["data"]!["items"]![0]!["id"]!.GetValue<string>();
        (await Get(client, $"/api/v1/facilities/{facility}/accounts", ceo)).Body["data"]!.AsArray().Count.Should().Be(7);
        await client.SendAsync(HttpMethod.Post, $"/api/v1/facilities/{facility}/deactivate", null, ceo);
        (await Get(client, $"{Portal}/home", gm)).Status.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task A_question_the_manual_misses_is_kept_for_that_facility_alone()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        factory.ManualPdf.Result = new PdfPages(["حريق المطبخ: شغل جهاز الإنذار وبلغ غرفة الأمن ثم أغلق محبس الغاز الرئيسي."]);
        var client = factory.CreateClient();
        var staff = await TokenAsync(client, "education");
        var facility = (await Get(client, "/api/v1/facilities?search=red%20sea", staff)).Body["data"]!["items"]![0]!["id"]!.GetValue<string>();
        await client.SendFormAsync($"/api/v1/facilities/{facility}/manual", NoFields, SampleFiles.Pdf, "دليل.pdf", staff);
        await factory.ReadNextManualAsync();
        factory.Chat.Reply = "الدليل لا يذكر ذلك.\nNOT_COVERED";
        var ask = new { messages = new[] { new { role = "user", content = "إجازات العيد كام يوم؟" } } };

        var (_, answer) = await client.SendAsync(HttpMethod.Post, $"{Portal}/manual/chat", ask, await TokenAsync(client, "facility-employee"));
        // The institute's own try is not the facility's question.
        await client.SendAsync(HttpMethod.Post, $"/api/v1/facilities/{facility}/manual/chat", ask, staff);
        var (_, list) = await Get(client, $"{Portal}/manual/unanswered", await TokenAsync(client, "facility-quality"));
        var (_, other) = await Get(client, $"{Portal}/manual/unanswered", await TokenAsync(client, "nile-gm"));
        var (_, institute) = await Get(client, "/api/v1/knowledge/unanswered", (await client.LoginCeoAsync()).Access);

        answer["data"]!["reply"]!.GetValue<string>().Should().Be("الدليل لا يذكر ذلك.");
        var kept = list["data"]!.AsArray().Single(q => q!["question"]!.GetValue<string>().Contains("إجازات"))!;
        kept["count"]!.GetValue<int>().Should().Be(1);
        other["data"]!.AsArray().Should().BeEmpty();
        institute.ToJsonString().Should().NotContain("إجازات");
    }

    [Fact]
    public async Task Home_and_readiness_show_approved_assessments_only()
    {
        await using var factory = new ApiFactory();
        await factory.SeedPortalAsync();
        var client = factory.CreateClient();
        var gm = await TokenAsync(client, "facility-gm");
        var (_, home) = await Get(client, $"{Portal}/home", gm);
        var (_, readiness) = await Get(client, $"{Portal}/readiness", gm);
        var (_, nile) = await Get(client, $"{Portal}/home", await TokenAsync(client, "nile-gm"));

        home["data"]!["trend"]!.AsArray().Should().HaveCount(2);
        // 74 of the 77 items that apply.
        home["data"]!["assessment"]!["percent"]!.GetValue<int>().Should().Be(96);
        home["data"]!["overdueFindings"]!.GetValue<int>().Should().Be(1);
        home["data"]!["tasks"]!.AsArray().Select(t => t!["kind"]!.GetValue<string>()).Should().Contain(["Finding", "Badge", "Payment"]);
        readiness["data"]!["missing"]!.AsArray().Should().HaveCount(3);
        readiness["data"]!["groups"]!.AsArray().Should().OnlyContain(g => g!["previousPercent"] != null);
        nile["data"]!["assessment"].Should().BeNull("its only assessment still waits for a signature");
    }
}
