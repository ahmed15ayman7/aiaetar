using System.Net;

using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// R1b: CERT-F04, the printed approval minutes of a certificate batch.
public class BatchMinutesTests
{
    private const string BulkIssues = "/api/v1/certificates/bulk-issues";

    private static string[] Trainee(string name, string nameAr, string idNumber) =>
        [name, nameAr, string.Empty, idNumber, string.Empty, "01005554433", $"{name.Split(' ')[0].ToLowerInvariant()}@example.com"];

    private static byte[] Sheet(params string[][] rows) => ExcelSheet.Write("Trainees", [BulkIssueService.Headers, .. rows]);

    private static async Task<string> PaidContractCohortAsync(HttpClient client)
    {
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, cohorts) = await client.SendAsync(HttpMethod.Get, "/api/v1/cohorts?type=Contract", token: ceo);
        var cohortId = cohorts["data"]!["items"]![0]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{cohortId}/contract-payment/confirm",
            new { paymentRef = "BANK-7781", twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        return cohortId;
    }

    private static async Task<string> UploadAsync(HttpClient client, string officer, string cohortId, byte[] sheet)
    {
        var (_, preview) = await client.SendFormAsync(BulkIssues,
            new Dictionary<string, string> { ["cohortId"] = cohortId, ["templateCode"] = "TRN" }, sheet, "trainees.xlsx", officer);
        return preview["data"]!["id"]!.GetValue<string>();
    }

    [Fact]
    public async Task The_minutes_of_a_finished_batch_list_what_it_issued_and_print_as_a_pdf()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var cohortId = await PaidContractCohortAsync(client);
        var id = await UploadAsync(client, officer, cohortId, Sheet(
            Trainee("Salma Nabil Ezzat", "سلمى نبيل عزت", "30101011234562"),
            Trainee("Tarek Hosny Amin", "طارق حسني أمين", "30101011234581")));
        await client.SendAsync(HttpMethod.Post, $"{BulkIssues}/{id}/confirm", new { eligibilityConfirmed = true }, officer);
        await factory.RunBulkIssuesAsync();

        using var response = await client.GetRawAsync($"{BulkIssues}/{id}/minutes", officer);
        var html = factory.PdfRenderer.LastHtml;

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        response.Content.Headers.ContentType!.MediaType.Should().Be("application/pdf");
        response.Content.Headers.ContentDisposition!.FileName.Should().Contain("CERT-F04");
        html.Should().NotBeNull();
        html.Should().Contain("CERT-F04").And.Contain("محضر اعتماد إصدار شهادات");
        html.Should().Contain("سلمى نبيل عزت").And.Contain("طارق حسني أمين");
        html.Should().Contain("المدير العام");
    }

    [Fact]
    public async Task Minutes_are_refused_for_a_batch_that_has_not_finished_issuing()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var cohortId = await PaidContractCohortAsync(client);
        var id = await UploadAsync(client, officer, cohortId, Sheet(Trainee("Salma Nabil Ezzat", "سلمى نبيل عزت", "30101011234562")));

        var (status, body) = await client.SendAsync(HttpMethod.Get, $"{BulkIssues}/{id}/minutes", token: officer);

        status.Should().Be(HttpStatusCode.Conflict);
        body.ErrorCode().Should().Be("Certificates.BatchNotCompleted");
    }

    [Fact]
    public async Task Minutes_of_an_unknown_batch_answer_not_found()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (officer, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

        var (status, body) = await client.SendAsync(HttpMethod.Get, $"{BulkIssues}/{Guid.NewGuid()}/minutes", token: officer);

        status.Should().Be(HttpStatusCode.NotFound);
        body.ErrorCode().Should().Be("Certificates.BatchNotFound");
    }
}
