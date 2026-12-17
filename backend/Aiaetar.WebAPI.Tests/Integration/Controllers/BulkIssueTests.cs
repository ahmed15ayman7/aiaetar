using System.Net;
using System.Text.Json;

using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.SignalR.Client;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class BulkIssueTests
{
    // What one live push is allowed: a LongPolling round trip through the test server, with room for a busy machine.
    private static readonly TimeSpan PerPushBudget = TimeSpan.FromSeconds(30);
    private const string BulkIssues = "/api/v1/certificates/bulk-issues";

    private static string[] Trainee(string name, string? nameAr, string idNumber, string phone = "01005554433") =>
        [name, nameAr ?? string.Empty, "", idNumber, "", phone, $"{name.Split(' ')[0].ToLowerInvariant()}@example.com"];

    private static byte[] Sheet(params string[][] rows) => ExcelSheet.Write("Trainees", [BulkIssueService.Headers, .. rows]);

    private static Task<(HttpStatusCode Status, System.Text.Json.Nodes.JsonNode Body)> Upload(HttpClient client, string token, string cohortId, byte[] file,
        string fileName = "trainees.xlsx") =>
        client.SendFormAsync(BulkIssues, new Dictionary<string, string> { ["cohortId"] = cohortId, ["templateCode"] = "TRN" }, file, fileName, token);

    // A facility cohort whose contract the CEO marked paid: everyone registered in it is paid.
    private static async Task<string> PaidContractCohortAsync(HttpClient client)
    {
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, cohorts) = await client.SendAsync(HttpMethod.Get, "/api/v1/cohorts?type=Contract", token: ceo);
        var cohortId = cohorts["data"]!["items"]![0]!["id"]!.GetValue<string>();
        var (paid, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/cohorts/{cohortId}/contract-payment/confirm",
            new { paymentRef = "BANK-7781", twoFactorCode = CeoCode() }, ceo);
        paid.Should().Be(HttpStatusCode.OK);
        return cohortId;
    }

    [Fact]
    public async Task An_upload_is_checked_row_by_row_and_the_good_rows_become_drafts_sent_for_approval()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var cohortId = await PaidContractCohortAsync(client);
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

        var (status, preview) = await Upload(client, officer, cohortId, Sheet(
            Trainee("Salma Nabil Ezzat", "سلمى نبيل عزت", "30101011234562"),
            Trainee("No Arabic Name", null, "30101011234571"),
            Trainee("Salma Again", "سلمى تاني", "30101011234562"),
            Trainee("Tarek Hosny Amin", "طارق حسني أمين", "30101011234581", phone: "1012345678")));

        status.Should().Be(HttpStatusCode.Created);
        var rows = preview["data"]!["rows"]!.AsArray();
        rows.Select(r => r!["status"]!.GetValue<string>()).Should().Equal("Ready", "Invalid", "Invalid", "Ready");
        rows[1]!["problems"]![0]!.GetValue<string>().Should().StartWith("Full name (Arabic)");
        rows[2]!["problems"]![0]!.GetValue<string>().Should().Be("The same ID number appears earlier in the file.");
        rows[0]!["idNumberMasked"]!.GetValue<string>().Should().NotContain("30101011234562");
        preview["data"]!["issuableRows"]!.GetValue<int>().Should().Be(2);

        var id = preview["data"]!["id"]!.GetValue<string>();
        (await factory.RunBulkIssuesAsync()).Should().Be(0, "nothing runs before it is confirmed");
        var (confirmed, _) = await client.SendAsync(HttpMethod.Post, $"{BulkIssues}/{id}/confirm", new { eligibilityConfirmed = true }, officer);
        await factory.RunBulkIssuesAsync();
        var (_, done) = await client.SendAsync(HttpMethod.Get, $"{BulkIssues}/{id}", token: officer);

        confirmed.Should().Be(HttpStatusCode.OK);
        done["data"]!["status"]!.GetValue<string>().Should().Be("Completed");
        done["data"]!["succeededRows"]!.GetValue<int>().Should().Be(2);
        var certificateId = done["data"]!["rows"]![3]!["certificateId"]!.GetValue<string>();
        var (_, certificate) = await client.SendAsync(HttpMethod.Get, $"/api/v1/certificates/{certificateId}", token: officer);
        certificate["data"]!["versions"]![0]!["state"]!.GetValue<string>().Should().Be("PendingApproval");

        using var report = await client.GetRawAsync($"{BulkIssues}/{id}/errors", officer);
        var reportRows = ExcelSheet.Read(await report.Content.ReadAsStreamAsync(TestContext.Current.CancellationToken), 6)!;
        reportRows.Skip(1).Select(r => r.Cells[0]).Should().Equal("3", "4");
    }

    [Fact]
    public async Task A_registered_person_whose_name_differs_is_issued_under_the_registered_name_with_a_warning()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var cohortId = await PaidContractCohortAsync(client);
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (created, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/people", new
        {
            fullName = "Nour Ahmed Saleh", fullNameAr = "نور أحمد صالح", idDocumentType = "NationalId", idNumber = "30101011234594",
            nationality = "EG", phone = "01005554499", email = "nour@example.com", roles = new[] { new { role = "Trainee" } },
        }, education);
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

        var (_, preview) = await Upload(client, officer, cohortId, Sheet(Trainee("Nour Ahmad Salih", "نور أحمد صالح", "30101011234594")));
        var id = preview["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Post, $"{BulkIssues}/{id}/confirm", new { eligibilityConfirmed = true }, officer);
        await factory.RunBulkIssuesAsync();
        var (_, done) = await client.SendAsync(HttpMethod.Get, $"{BulkIssues}/{id}", token: officer);
        var (_, certificate) = await client.SendAsync(HttpMethod.Get,
            $"/api/v1/certificates/{done["data"]!["rows"]![0]!["certificateId"]!.GetValue<string>()}", token: officer);

        created.Should().Be(HttpStatusCode.Created);
        preview["data"]!["rows"]![0]!["status"]!.GetValue<string>().Should().Be("Warning");
        done["data"]!["rows"]![0]!["status"]!.GetValue<string>().Should().Be("Succeeded");
        certificate["data"]!["versions"]![0]!["holderName"]!.GetValue<string>().Should().Be("Nour Ahmed Saleh");
        certificate.ToJsonString().Should().Contain("Certificates.Warning.NameDiffersFromFile", "bulk approval leaves warned drafts out");
    }

    [Fact]
    public async Task New_trainees_of_an_unpaid_cohort_are_refused_and_there_is_nothing_to_confirm()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, cohorts) = await client.SendAsync(HttpMethod.Get, "/api/v1/cohorts?type=Contract", token: ceo);
        var cohortId = cohorts["data"]!["items"]![0]!["id"]!.GetValue<string>();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

        var (_, preview) = await Upload(client, officer, cohortId, Sheet(Trainee("Salma Nabil Ezzat", "سلمى نبيل عزت", "30101011234562")));
        var (status, body) = await client.SendAsync(HttpMethod.Post, $"{BulkIssues}/{preview["data"]!["id"]!.GetValue<string>()}/confirm",
            new { eligibilityConfirmed = true }, officer);

        preview["data"]!["rows"]![0]!["problems"]![0]!.GetValue<string>().Should().Contain("payment");
        status.Should().Be(HttpStatusCode.BadRequest);
        body.ErrorCode().Should().Be("BulkIssue.NothingToIssue");
    }

    [Fact]
    public async Task Only_the_template_layout_is_accepted()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var cohortId = await PaidContractCohortAsync(client);
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

        var (notExcel, notExcelBody) = await Upload(client, officer, cohortId, SampleFiles.Pdf, "trainees.xlsx");
        var (wrong, wrongBody) = await Upload(client, officer, cohortId, ExcelSheet.Write("Sheet1", [["Name", "ID"], ["A", "1"]]));
        using var template = await client.GetRawAsync($"{BulkIssues}/template", officer);
        var templateRows = ExcelSheet.Read(await template.Content.ReadAsStreamAsync(TestContext.Current.CancellationToken), 7)!;

        notExcel.Should().Be(HttpStatusCode.UnsupportedMediaType);
        notExcelBody.ErrorCode().Should().Be("BulkIssue.NotExcel");
        wrong.Should().Be(HttpStatusCode.BadRequest);
        wrongBody.ErrorCode().Should().Be("BulkIssue.WrongColumns");
        templateRows.Single().Cells.Should().Equal(BulkIssueService.Headers);
    }

    [Fact]
    public async Task Confirming_needs_the_eligibility_statement_and_preparing_needs_the_draft_permission()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var cohortId = await PaidContractCohortAsync(client);
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (_, preview) = await Upload(client, officer, cohortId, Sheet(Trainee("Salma Nabil Ezzat", "سلمى نبيل عزت", "30101011234562")));
        var (unconfirmed, _) = await client.SendAsync(HttpMethod.Post, $"{BulkIssues}/{preview["data"]!["id"]!.GetValue<string>()}/confirm",
            new { eligibilityConfirmed = false }, officer);
        var (forbidden, _) = await Upload(client, education, cohortId, Sheet(Trainee("Salma Nabil Ezzat", "سلمى نبيل عزت", "30101011234562")));

        unconfirmed.Should().Be(HttpStatusCode.UnprocessableEntity);
        forbidden.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Row_messages_are_read_in_the_reader_s_language_whoever_uploaded()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var cohortId = await PaidContractCohortAsync(client);
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

        var (_, preview) = await Upload(client, officer, cohortId, Sheet(
            Trainee("Salma Nabil Ezzat", "سلمى نبيل عزت", "30101011234562"),
            Trainee("Salma Again", "سلمى تاني", "30101011234562"),
            Trainee("No Arabic Name", null, "30101011234571")));
        var id = preview["data"]!["id"]!.GetValue<string>();
        var (_, arabic) = await client.SendAsync(HttpMethod.Get, $"{BulkIssues}/{id}", token: officer,
            headers: new Dictionary<string, string> { ["Accept-Language"] = "ar" });

        preview["data"]!["rows"]![1]!["problems"]![0]!.GetValue<string>().Should().Be("The same ID number appears earlier in the file.");
        arabic["data"]!["rows"]![1]!["problems"]![0]!.GetValue<string>().Should().Be("رقم الهوية ده مكرر في صف سابق من الملف.");
        arabic["data"]!["rows"]![2]!["problems"]![0]!.GetValue<string>().Should().StartWith("الاسم بالعربية: ");
    }

    [Fact]
    public async Task A_run_interrupted_by_a_restart_is_picked_up_again_once_it_goes_quiet()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var cohortId = await PaidContractCohortAsync(client);
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (_, preview) = await Upload(client, officer, cohortId, Sheet(Trainee("Salma Nabil Ezzat", "سلمى نبيل عزت", "30101011234562")));
        var id = Guid.Parse(preview["data"]!["id"]!.GetValue<string>());
        await client.SendAsync(HttpMethod.Post, $"{BulkIssues}/{id}/confirm", new { eligibilityConfirmed = true }, officer);

        // The process died right after claiming it.
        await using (var scope = factory.Services.CreateAsyncScope())
            await scope.ServiceProvider.GetRequiredService<AiaetarDbContext>().BulkIssueJobs.Where(j => j.Id == id)
                .ExecuteUpdateAsync(j => j.SetProperty(x => x.Status, BulkIssueStatus.Running), TestContext.Current.CancellationToken);
        var whileFresh = await factory.RunBulkIssuesAsync();
        factory.Clock.Now = DateTimeOffset.UtcNow.AddMinutes(11);
        var onceStale = await factory.RunBulkIssuesAsync();
        var (_, done) = await client.SendAsync(HttpMethod.Get, $"{BulkIssues}/{id}", token: officer);

        whileFresh.Should().Be(0, "a run that is still moving belongs to whoever claimed it");
        onceStale.Should().Be(1);
        done["data"]!["status"]!.GetValue<string>().Should().Be("Completed");
        done["data"]!["succeededRows"]!.GetValue<int>().Should().Be(1);
    }

    [Fact]
    public async Task Progress_is_pushed_live_to_whoever_watches_the_upload()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var cohortId = await PaidContractCohortAsync(client);
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (_, preview) = await Upload(client, officer, cohortId, Sheet(
            Trainee("Salma Nabil Ezzat", "سلمى نبيل عزت", "30101011234562"),
            Trainee("Tarek Hosny Amin", "طارق حسني أمين", "30101011234581")));
        var id = preview["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Post, $"{BulkIssues}/{id}/confirm", new { eligibilityConfirmed = true }, officer);

        HubConnection Connect(string token) => new HubConnectionBuilder()
            .WithUrl(new Uri(factory.Server.BaseAddress, "api/v1/certificates/bulk-issues/hub"), options =>
            {
                options.HttpMessageHandlerFactory = _ => factory.Server.CreateHandler();
                options.Transports = HttpTransportType.LongPolling; // what the admin's BFF can carry
                options.Headers["Authorization"] = $"Bearer {token}";
            })
            .Build();

        await using var watcher = Connect(officer);
        var updates = new List<JsonElement>();
        var completed = new TaskCompletionSource();
        watcher.On<JsonElement>("progress", update =>
        {
            lock (updates)
                updates.Add(update);
            if (update.GetProperty("status").GetString() == "Completed")
                completed.TrySetResult();
        });
        await watcher.StartAsync(TestContext.Current.CancellationToken);
        await watcher.InvokeAsync("Watch", Guid.Parse(id), TestContext.Current.CancellationToken);
        await factory.RunBulkIssuesAsync();
        // Three pushes, each a LongPolling round trip through the test server. Under a full-suite run the same three
        // took over twenty seconds, which a fixed 20 s cap reads as a failure. The wait is on the condition (the
        // "Completed" push) with a budget per push, so a slow machine still passes and a real hang still fails the
        // test instead of hanging the suite.
        await completed.Task.WaitAsync(PerPushBudget * 3, TestContext.Current.CancellationToken);

        await using var outsider = Connect(education);
        var refused = async () => await outsider.StartAsync(TestContext.Current.CancellationToken);

        updates.Select(u => u.GetProperty("processedRows").GetInt32()).Should().Equal(1, 2, 2);
        updates[^1].GetProperty("succeededRows").GetInt32().Should().Be(2);
        await refused.Should().ThrowAsync<HttpRequestException>("watching needs certificates.draft");
    }
}
