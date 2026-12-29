using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// Facility assessments and their findings: three signatures by different people, a finding for every unmet item, and
// a closure someone else verified.
public class AssessmentTests
{
    private const string Api = "/api/v1";
    private const string Assessments = $"{Api}/assessments";
    private const string Findings = $"{Api}/findings";

    private static async Task<string> QualityAsync(HttpClient client) =>
        (await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "quality@dev.aiaetar.local")).Access;

    private static async Task<string> FacilityAsync(HttpClient client, string token) =>
        (await client.SendAsync(HttpMethod.Get, $"{Api}/facilities?search=red%20sea", token: token)).Body["data"]!["items"]![0]!["id"]!.GetValue<string>();

    private static async Task<(string Id, string FacilityId)> OpenAsync(HttpClient client, string token)
    {
        var facilityId = await FacilityAsync(client, token);
        var (status, body) = await client.SendAsync(HttpMethod.Post, Assessments, new
        {
            facilityId,
            type = "IntegratedInternalAudit",
            stage = "InOperation",
            auditDate = "2026-12-01",
            leadAuditor = "Sample Auditor",
        }, token);
        status.Should().Be(HttpStatusCode.Created, body.ToJsonString());
        return (body["data"]!["id"]!.GetValue<string>(), facilityId);
    }

    private static Task<(HttpStatusCode Status, JsonNode Body)> AnswerAsync(HttpClient client, string token, string id, IEnumerable<int> positions, string? result, string? note = null) =>
        client.SendAsync(HttpMethod.Put, $"{Assessments}/{id}/items", new { items = positions.Select(position => new { position, result, note }) }, token);

    private static Task<(HttpStatusCode Status, JsonNode Body)> PostAsync(HttpClient client, string token, string url, object? body = null) =>
        client.SendAsync(HttpMethod.Post, url, body ?? new { }, token);

    private static object FindingBody(string facilityId, string? assessmentId, int? itemPosition, string kind = "Minor", string? dueOn = "2027-01-15") => new
    {
        facilityId,
        assessmentId,
        itemPosition,
        @class = kind,
        requirement = "Approved organisation chart",
        evidence = "No chart was shown on site",
        responsible = "Operator",
        dueOn,
    };

    [Fact]
    public async Task An_assessment_is_answered_submitted_reviewed_and_approved_by_different_people()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var quality = await QualityAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var (id, facilityId) = await OpenAsync(client, quality);

        var (_, answered) = await AnswerAsync(client, quality, id, Enumerable.Range(2, 76), "Met");
        answered["data"]!["score"]!["verdict"]!.GetValue<string>().Should().Be("Incomplete");
        (await PostAsync(client, quality, $"{Assessments}/{id}/submit")).Body.ErrorCode().Should().Be("Assessments.ItemsUnreviewed");

        // Item 78 is critical: "not applicable" needs its reason.
        await AnswerAsync(client, quality, id, [1], "Unmet");
        await AnswerAsync(client, quality, id, [78], "NotApplicable");
        (await PostAsync(client, quality, $"{Assessments}/{id}/submit")).Body.ErrorCode().Should().Be("Assessments.CriticalNeedsReason");
        await AnswerAsync(client, quality, id, [78], "NotApplicable", "No pilot operation: the site is already running");

        // Item 1 is unmet with no finding yet.
        var (_, missing) = await PostAsync(client, quality, $"{Assessments}/{id}/submit");
        missing.ErrorCode().Should().Be("Assessments.FindingsMissing");
        missing["message"]!.GetValue<string>().Should().Contain("001");
        (await PostAsync(client, quality, Findings, FindingBody(facilityId, id, 1))).Status.Should().Be(HttpStatusCode.Created);

        var (submitted, submittedBody) = await PostAsync(client, quality, $"{Assessments}/{id}/submit");
        submitted.Should().Be(HttpStatusCode.OK, submittedBody.ToJsonString());
        submittedBody["data"]!["score"]!["verdict"]!.GetValue<string>().Should().Be("Conditional");

        // Locked while it is with the signers, and the auditor can't be one of them.
        (await AnswerAsync(client, quality, id, [1], "Met")).Body.ErrorCode().Should().Be("Assessments.NotDraft");
        (await PostAsync(client, quality, $"{Assessments}/{id}/review")).Body.ErrorCode().Should().Be("Assessments.SelfApproval");
        (await PostAsync(client, quality, $"{Assessments}/{id}/approve", new { twoFactorCode = "000000" })).Status.Should().Be(HttpStatusCode.Forbidden);
        (await PostAsync(client, ceo, $"{Assessments}/{id}/approve", new { twoFactorCode = CertificateLifecycleTests.CeoCode() })).Body
            .ErrorCode().Should().Be("Assessments.NotPendingApproval");

        (await PostAsync(client, ceo, $"{Assessments}/{id}/review")).Status.Should().Be(HttpStatusCode.OK);
        (await PostAsync(client, ceo, $"{Assessments}/{id}/approve", new { twoFactorCode = "000000" })).Status.Should().NotBe(HttpStatusCode.OK);
        var (approved, approvedBody) = await PostAsync(client, ceo, $"{Assessments}/{id}/approve", new { twoFactorCode = CertificateLifecycleTests.CeoCode() });
        approved.Should().Be(HttpStatusCode.OK, approvedBody.ToJsonString());
        approvedBody["data"]!["status"]!.GetValue<string>().Should().Be("Approved");
        approvedBody["data"]!["signatures"]!.AsArray().Should().OnlyContain(s => s!["at"] != null && s["name"] != null);

        // An approved report stays; its follow-up dates still move.
        (await client.SendAsync(HttpMethod.Delete, $"{Assessments}/{id}", token: quality)).Status.Should().Be(HttpStatusCode.Conflict);
        var (_, followed) = await PostAsync(client, quality, $"{Assessments}/{id}/follow-ups", new { kind = "FieldVisit", dueOn = "2027-01-20" });
        var followUpId = followed["data"]!["followUps"]![0]!["id"]!.GetValue<string>();
        (await PostAsync(client, quality, $"{Assessments}/{id}/follow-ups/{followUpId}/done")).Body["data"]!["followUps"]![0]!["doneAt"].Should().NotBeNull();
    }

    [Fact]
    public async Task A_returned_assessment_is_a_draft_again_with_the_reason_and_no_signatures()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var quality = await QualityAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var (id, _) = await OpenAsync(client, quality);
        await AnswerAsync(client, quality, id, Enumerable.Range(1, 78), "Met");
        await PostAsync(client, quality, $"{Assessments}/{id}/submit");

        (await PostAsync(client, ceo, $"{Assessments}/{id}/return", new { reason = " " })).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        var (_, returned) = await PostAsync(client, ceo, $"{Assessments}/{id}/return", new { reason = "Attach the evacuation drill record" });

        returned["data"]!["status"]!.GetValue<string>().Should().Be("Draft");
        returned["data"]!["returnReason"]!.GetValue<string>().Should().Be("Attach the evacuation drill record");
        returned["data"]!["signatures"]!.AsArray().Should().OnlyContain(s => s!["at"] == null);
        var (_, bell) = await client.SendAsync(HttpMethod.Get, $"{Api}/notifications/in-app", token: quality);
        bell.ToJsonString().Should().Contain("assessment.returned");
    }

    [Fact]
    public async Task The_header_keeps_what_is_left_out_and_refuses_an_area_excluded_without_a_reason()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var quality = await QualityAsync(client);
        var (id, _) = await OpenAsync(client, quality);
        Task<(HttpStatusCode Status, JsonNode Body)> Put(object body) => client.SendAsync(HttpMethod.Put, $"{Assessments}/{id}", body, quality);

        await Put(new { owner = "Owner Co", standards = new[] { "ISO9001" }, plan = new[] { new { position = 3, responsible = "Facilities", dueOn = "2027-02-01" } } });
        var (_, saved) = await Put(new { @operator = "Operator Co", excludedAreas = new Dictionary<string, string> { ["elevators"] = "No elevators" } });

        var data = saved["data"]!;
        data["owner"]!.GetValue<string>().Should().Be("Owner Co");
        data["plan"]![2]!["dueOn"]!.GetValue<string>().Should().Be("2027-02-01");
        data["standards"]!.AsArray().Count(s => s!["applies"]!.GetValue<bool>()).Should().Be(1);
        data["areas"]!.AsArray().Single(a => a!["code"]!.GetValue<string>() == "elevators")!["excludedReason"]!.GetValue<string>().Should().Be("No elevators");
        (await Put(new { excludedAreas = new Dictionary<string, string> { ["elevators"] = "" } })).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await Put(new { standards = new[] { "ISO1" } })).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await Put(new { owner = "" })).Body["data"]!["owner"].Should().BeNull();
    }

    [Fact]
    public async Task A_finding_closes_only_on_evidence_someone_else_verified_and_can_be_reopened()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var quality = await QualityAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var facilityId = await FacilityAsync(client, quality);

        (await PostAsync(client, quality, Findings, FindingBody(facilityId, null, null, "Major", dueOn: null))).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        var (_, created) = await PostAsync(client, quality, Findings, FindingBody(facilityId, null, null, "Major"));
        var id = created["data"]!["id"]!.GetValue<string>();
        created["data"]!["number"]!.GetValue<string>().Should().MatchRegex(@"^NCR-\d{4}-0005$");

        (await PostAsync(client, ceo, $"{Findings}/{id}/verify", new { effective = true })).Body.ErrorCode().Should().Be("Findings.NotAwaitingVerification");
        (await PostAsync(client, quality, $"{Findings}/{id}/resolve", new { resolution = "Fixed", fileId = Guid.NewGuid() })).Body.ErrorCode().Should().Be("Files.NotFound");
        var (_, file) = await client.SendFormAsync($"{Assessments}/files", new Dictionary<string, string>(), SampleFiles.Pdf, "proof.pdf", quality);
        var fileId = file["data"]!["id"]!.GetValue<string>();
        (await PostAsync(client, quality, $"{Findings}/{id}/resolve", new { resolution = "Fixed", fileId })).Status.Should().Be(HttpStatusCode.OK);

        (await PostAsync(client, quality, $"{Findings}/{id}/verify", new { effective = true })).Body.ErrorCode().Should().Be("Findings.SelfVerification");
        (await PostAsync(client, ceo, $"{Findings}/{id}/verify", new { effective = false })).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await PostAsync(client, ceo, $"{Findings}/{id}/verify", new { effective = true })).Body["data"]!["status"]!.GetValue<string>().Should().Be("Closed");
        (await client.SendAsync(HttpMethod.Delete, $"{Findings}/{id}", token: quality)).Status.Should().Be(HttpStatusCode.Conflict);

        var (_, reopened) = await PostAsync(client, ceo, $"{Findings}/{id}/verify", new { effective = false, note = "It came back" });
        reopened["data"]!["status"]!.GetValue<string>().Should().Be("Open");
        reopened["data"]!["closedAt"].Should().BeNull();
    }

    [Fact]
    public async Task The_report_prints_before_and_after_the_approval_without_a_draft_mark()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var quality = await QualityAsync(client);
        var renderer = factory.PdfRenderer;
        var (_, list) = await client.SendAsync(HttpMethod.Get, $"{Assessments}?pageSize=50", token: quality);
        string Of(string status) => list["data"]!["items"]!.AsArray().First(a => a!["status"]!.GetValue<string>() == status)!["id"]!.GetValue<string>();

        (await client.GetRawAsync($"{Assessments}/{Of("Draft")}/report", quality)).StatusCode.Should().Be(HttpStatusCode.OK);
        renderer.LastHtml.Should().NotContain("DRAFT").And.NotContain("مسودة");
        (await client.GetRawAsync($"{Assessments}/{Of("Approved")}/report", quality)).StatusCode.Should().Be(HttpStatusCode.OK);
        renderer.LastHtml.Should().NotContain("DRAFT").And.Contain("ليس شهادة مطابقة ISO");
    }

    [Fact]
    public async Task The_department_pages_count_the_seeded_registers()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var quality = await QualityAsync(client);

        var (status, body) = await client.SendAsync(HttpMethod.Get, $"{Api}/departments/quality", token: quality);
        status.Should().Be(HttpStatusCode.OK, body.ToJsonString());
        var data = body["data"]!;
        data["openAssessments"]!.GetValue<int>().Should().Be(3);
        data["openNonconformities"]!.GetValue<int>().Should().Be(3);
        data["openMajor"]!.GetValue<int>().Should().Be(1);
        data["findingsByMonth"]!.AsArray().Should().HaveCount(6);
        data["latest"]!.AsArray().Should().HaveCount(4);
        data["upcoming"]!.AsArray().Should().NotBeEmpty();

        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (trainingStatus, training) = await client.SendAsync(HttpMethod.Get, $"{Api}/departments/training", token: education);
        trainingStatus.Should().Be(HttpStatusCode.OK, training.ToJsonString());
        var journey = training["data"]!["journey"]!;
        journey["registered"]!.GetValue<int>().Should().BeGreaterThan(0).And.BeGreaterThanOrEqualTo(journey["paid"]!.GetValue<int>());
        training["data"]!["registeredThisYear"]!.AsArray().Should().HaveCount(12);
    }

    [Fact]
    public async Task Roles_without_the_permission_are_refused()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (certificates, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");

        (await client.SendAsync(HttpMethod.Get, Assessments, token: certificates)).Status.Should().Be(HttpStatusCode.Forbidden);
        (await client.SendAsync(HttpMethod.Get, Findings, token: education)).Status.Should().Be(HttpStatusCode.OK);
        (await PostAsync(client, education, Assessments, new { })).Status.Should().Be(HttpStatusCode.Forbidden);
    }
}
