using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// The readiness measurement of an assessment: evidence before "met", nothing left open or unexplained at the closure,
// and a new revision each time it is opened again.
public class MeasurementTests
{
    private const string Assessments = "/api/v1/assessments";

    private static async Task<string> QualityAsync(HttpClient client) =>
        (await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "quality@dev.aiaetar.local")).Access;

    private static async Task<string> AssessmentAsync(HttpClient client, string token, string status) =>
        (await client.SendAsync(HttpMethod.Get, $"{Assessments}?pageSize=50", token: token)).Body["data"]!["items"]!.AsArray()
            .First(a => a!["status"]!.GetValue<string>() == status)!["id"]!.GetValue<string>();

    private static Task<(HttpStatusCode Status, JsonNode Body)> AnswerAsync(HttpClient client, string token, string url, params object[] answers) =>
        client.SendAsync(HttpMethod.Put, $"{url}/answers", new { answers }, token);

    [Fact]
    public async Task A_measurement_is_opened_answered_with_evidence_closed_and_opened_again()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var quality = await QualityAsync(client);
        var assessmentId = await AssessmentAsync(client, quality, "PendingReview");
        var url = $"{Assessments}/{assessmentId}/measurement";
        Task<(HttpStatusCode Status, JsonNode Body)> Post(string path = "") => client.SendAsync(HttpMethod.Post, url + path, new { }, quality);

        (await client.SendAsync(HttpMethod.Get, url, token: quality)).Body.ErrorCode().Should().Be("Measurements.NotFound");
        var (created, body) = await Post();
        created.Should().Be(HttpStatusCode.Created, body.ToJsonString());
        body["data"]!["number"]!.GetValue<string>().Should().EndWith("-002");
        (await Post()).Body.ErrorCode().Should().Be("Measurements.Exists");
        (await client.SendAsync(HttpMethod.Get, $"{Assessments}/{assessmentId}", token: quality)).Body["data"]!["measurementNumber"].Should().NotBeNull();

        // "Met" needs evidence, even in another letter case; the party's evidence can wait for its result.
        (await AnswerAsync(client, quality, url, new { position = 1, result = "met" })).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await AnswerAsync(client, quality, url, new { position = 58, result = "Unmet" })).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await AnswerAsync(client, quality, url, new { position = 1, evidenceFileId = Guid.NewGuid() })).Body.ErrorCode().Should().Be("Files.NotFound");
        (await AnswerAsync(client, quality, url, new { position = 1, evidenceReference = "LIC-1" })).Body["data"]!["score"]!["unanswered"]!.GetValue<int>().Should().Be(57);

        await AnswerAsync(client, quality, url, Enumerable.Range(1, 56).Select(position => (object)new { position, evidenceReference = "DOC", result = "Met" }).ToArray());
        (await Post("/close")).Body.ErrorCode().Should().Be("Measurements.Unanswered");
        await AnswerAsync(client, quality, url, new { position = 57, result = "NotApplicable" });
        var (_, unexplained) = await Post("/close");
        unexplained.ErrorCode().Should().Be("Measurements.DetailsMissing");
        unexplained["message"]!.GetValue<string>().Should().Contain("JNT-08");
        await AnswerAsync(client, quality, url, new { position = 57, result = "Partial", note = "Awaiting the authority", responsible = "Owner", dueOn = "2027-02-01" });

        // A copy is signed after the closure, never before it.
        var (_, file) = await client.SendFormAsync($"{Assessments}/files", new Dictionary<string, string>(), SampleFiles.Pdf, "signed.pdf", quality);
        var copy = new { party = "Owner", fileId = file["data"]!["id"]!.GetValue<string>() };
        Task<(HttpStatusCode Status, JsonNode Body)> Sign(object dto) => client.SendAsync(HttpMethod.Put, $"{url}/signed-copies", dto, quality);
        (await Sign(copy)).Body.ErrorCode().Should().Be("Measurements.NotClosed");

        var (closed, closedBody) = await Post("/close");
        closed.Should().Be(HttpStatusCode.OK, closedBody.ToJsonString());
        closedBody["data"]!["closedBy"].Should().NotBeNull();
        (await AnswerAsync(client, quality, url, new { position = 1, result = "Unmet" })).Body.ErrorCode().Should().Be("Measurements.Closed");
        (await Sign(new { party = "All", copy.fileId })).Status.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await Sign(copy)).Body["data"]!["parties"]![0]!["signedCopyFileId"]!.GetValue<string>().Should().Be(copy.fileId);

        var reopened = (await Post("/reopen")).Body["data"]!;
        reopened["revision"]!.GetValue<int>().Should().Be(1);
        reopened["closedAt"].Should().BeNull();
        reopened["parties"]![0]!["signedCopyFileId"].Should().BeNull();
        reopened["score"]!["unanswered"]!.GetValue<int>().Should().Be(0);
    }

    [Fact]
    public async Task The_report_is_a_draft_until_the_closure_and_a_party_gets_only_its_own_questions()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var quality = await QualityAsync(client);
        var url = $"{Assessments}/{await AssessmentAsync(client, quality, "Approved")}/measurement/report";

        (await client.GetRawAsync(url, quality)).StatusCode.Should().Be(HttpStatusCode.OK);
        factory.PdfRenderer.LastHtml.Should().Contain("DRAFT").And.Contain("غير مسموح بالتشغيل").And.Contain("FMC-01");
        (await client.GetRawAsync($"{url}?party=Owner", quality)).StatusCode.Should().Be(HttpStatusCode.OK);
        factory.PdfRenderer.LastHtml.Should().NotContain("DRAFT").And.Contain("OWN-01").And.NotContain("FMC-01");
        (await client.GetRawAsync($"{url}?party=9", quality)).StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Only_quality_staff_change_a_measurement()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var quality = await QualityAsync(client);
        var url = $"{Assessments}/{await AssessmentAsync(client, quality, "Approved")}/measurement";
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (certificates, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

        (await client.SendAsync(HttpMethod.Get, url, token: education)).Status.Should().Be(HttpStatusCode.OK);
        (await AnswerAsync(client, education, url, new { position = 1 })).Status.Should().Be(HttpStatusCode.Forbidden);
        (await client.SendAsync(HttpMethod.Get, url, token: certificates)).Status.Should().Be(HttpStatusCode.Forbidden);
    }
}
