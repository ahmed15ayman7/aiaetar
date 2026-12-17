using System.Net;

using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.SignalR.Client;

using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// The bell: who is told, what they see, and that the live channel reaches that person and nobody else.
public class InAppNotificationTests
{
    private const string Bell = "/api/v1/notifications/in-app";

    private static async Task<string> BellAs(HttpClient client, string token) =>
        (await client.SendAsync(HttpMethod.Get, Bell, token: token)).Body["data"]!["items"]!.ToJsonString();

    [Fact]
    public async Task A_draft_sent_for_approval_reaches_the_approvers_bell_and_not_the_preparer()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var (_, before) = await client.SendAsync(HttpMethod.Get, Bell, token: ceo);

        var id = await SubmittedQualificationAsync(client, officer);

        var (_, mine) = await client.SendAsync(HttpMethod.Get, Bell, token: ceo);
        var item = mine["data"]!["items"]![0]!;
        item["type"]!.GetValue<string>().Should().Be(InAppNotificationTypes.CertificateSubmitted);
        item["relatedId"]!.GetValue<string>().Should().Be(id.ToString());
        item["isRead"]!.GetValue<bool>().Should().BeFalse();
        item["payload"]!["name"]!.GetValue<string>().Should().NotBeNullOrWhiteSpace();
        mine["data"]!["totalItems"]!.GetValue<int>().Should().Be(before["data"]!["totalItems"]!.GetValue<int>() + 1);

        // The person who prepared it is not told about their own action.
        (await BellAs(client, officer)).Should().NotContain(InAppNotificationTypes.CertificateSubmitted);
    }

    [Fact]
    public async Task The_bell_counts_the_unread_and_marking_them_read_clears_the_count()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (_, count) = await client.SendAsync(HttpMethod.Get, $"{Bell}/unread-count", token: ceo);
        count["data"]!.GetValue<int>().Should().BeGreaterThan(0, "the development seed leaves the CEO unread rows");
        var (_, list) = await client.SendAsync(HttpMethod.Get, $"{Bell}?unreadOnly=true&pageSize=100", token: ceo);
        var id = list["data"]!["items"]![0]!["id"]!.GetValue<string>();

        var (read, _) = await client.SendAsync(HttpMethod.Post, $"{Bell}/{id}/read", new { }, ceo);
        read.Should().Be(HttpStatusCode.OK);
        var (_, after) = await client.SendAsync(HttpMethod.Get, $"{Bell}/unread-count", token: ceo);
        after["data"]!.GetValue<int>().Should().Be(count["data"]!.GetValue<int>() - 1);

        // Someone else's notification cannot be marked read by guessing its id.
        var (it, _) = await SignInWithTwoFactorAsync(client, "it@dev.aiaetar.local");
        var (foreign, _) = await client.SendAsync(HttpMethod.Post, $"{Bell}/{id}/read", new { }, it);
        foreign.Should().Be(HttpStatusCode.NotFound);

        var (all, _) = await client.SendAsync(HttpMethod.Post, $"{Bell}/read-all", new { }, ceo);
        all.Should().Be(HttpStatusCode.OK);
        var (_, none) = await client.SendAsync(HttpMethod.Get, $"{Bell}/unread-count", token: ceo);
        none["data"]!.GetValue<int>().Should().Be(0);
    }

    [Fact]
    public async Task A_draft_sent_back_reaches_its_preparer_only()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");
        var id = await SubmittedQualificationAsync(client, officer);

        var (returned, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/certificates/{id}/return",
            new { reason = "The program title does not match the cohort." }, ceo);
        returned.Should().Be(HttpStatusCode.OK);

        var mine = await BellAs(client, officer);
        mine.Should().Contain(InAppNotificationTypes.CertificateReturned);
        mine.Should().Contain("The program title does not match the cohort.");
        (await BellAs(client, ceo)).Should().NotContain(InAppNotificationTypes.CertificateReturned);
    }

    [Fact]
    public async Task What_the_public_site_sends_in_raises_a_notification_for_the_people_who_handle_it()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");
        var (quality, _) = await SignInWithTwoFactorAsync(client, "quality@dev.aiaetar.local");

        // A writer sends an article through the public form: the editors hear about it in the bell.
        var (_, uploaded) = await client.SendFormAsync("/api/v1/public/magazine/submissions/files", new Dictionary<string, string>(), SampleFiles.Pdf, "article.pdf");
        var (_, sent) = await client.SendAsync(HttpMethod.Post, "/api/v1/public/magazine/submissions", new
        {
            fullName = "Nour Adel",
            email = "nour@example.com",
            title = "Revenue management after the boom",
            fileId = Guid.Parse(uploaded["data"]!["id"]!.GetValue<string>()),
            consentAccepted = true,
        });
        sent["data"]!["trackingNumber"]!.GetValue<string>().Should().StartWith("MAG-");
        (await BellAs(client, editor)).Should().Contain(InAppNotificationTypes.MagazineSubmissionReceived);

        // A visitor reports a certificate that did not verify: the quality manager (and the CEO) hear about it.
        var (reported, _) = await client.SendFormAsync("/api/v1/public/verify/reports", new Dictionary<string, string>
        {
            ["name"] = "Mostafa Adel",
            ["organization"] = "Cairo University",
            ["email"] = "mostafa@example.com",
            ["note"] = "The certificate they brought does not verify.",
            ["triedValue"] = "AIA-2025-00012",
        });
        reported.Should().Be(HttpStatusCode.Created);
        (await BellAs(client, quality)).Should().Contain(InAppNotificationTypes.VerificationReportReceived);
    }

    [Fact]
    public async Task The_hub_pushes_a_new_notification_to_that_person_and_nobody_else()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (it, _) = await SignInWithTwoFactorAsync(client, "it@dev.aiaetar.local");
        var (officer, _) = await SignInWithTwoFactorAsync(client, "certificates@dev.aiaetar.local");

        // Through the admin's BFF: same hub path, server-sent events or long polling, the token in a header.
        HubConnection Connect(string token) => new HubConnectionBuilder()
            .WithUrl(new Uri(factory.Server.BaseAddress, "api/v1/notifications/hub"), options =>
            {
                options.HttpMessageHandlerFactory = _ => factory.Server.CreateHandler();
                options.Transports = HttpTransportType.LongPolling;
                options.Headers["Authorization"] = $"Bearer {token}";
            })
            .Build();

        await using var mine = Connect(ceo);
        var received = new TaskCompletionSource<string>();
        mine.On<System.Text.Json.JsonElement>("notification", n => received.TrySetResult(n.GetProperty("type").GetString()!));
        await mine.StartAsync(TestContext.Current.CancellationToken);

        await using var other = Connect(it);
        var stranger = new TaskCompletionSource<string>();
        other.On<System.Text.Json.JsonElement>("notification", n => stranger.TrySetResult(n.GetProperty("type").GetString()!));
        await other.StartAsync(TestContext.Current.CancellationToken);

        var id = await SubmittedQualificationAsync(client, officer);

        (await received.Task.WaitAsync(TimeSpan.FromSeconds(20), TestContext.Current.CancellationToken))
            .Should().Be(InAppNotificationTypes.CertificateSubmitted);
        stranger.Task.IsCompleted.Should().BeFalse("the certificate officer's draft is not IT's business");
    }

    [Fact]
    public async Task A_connection_without_a_valid_session_is_refused()
    {
        await using var factory = new ApiFactory();
        var connection = new HubConnectionBuilder()
            .WithUrl(new Uri(factory.Server.BaseAddress, "api/v1/notifications/hub"), options =>
            {
                options.HttpMessageHandlerFactory = _ => factory.Server.CreateHandler();
                options.Transports = HttpTransportType.LongPolling;
            })
            .Build();

        var refused = async () => await connection.StartAsync(TestContext.Current.CancellationToken);
        await refused.Should().ThrowAsync<Exception>();
    }
}
