using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Enums;
using Aiaetar.Services.Services.IntegrationService.Webhooks;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// The webhook path end to end: a change writes the delivery in its own transaction, the job posts it signed, and what
// the receiver answered is kept on the delivery so a partner can be told what happened without reading server logs.
public class WebhookDeliveryTests
{
    private const string Clients = "/api/v1/integrations/clients";
    private const string Webhooks = "/api/v1/integrations/webhooks";

    private sealed record Received(string Body, string Signature, string Event);

    // A real listener on a loopback port, so the adapter's own request, headers and signature are what is checked.
    private static int FreePort()
    {
        using var socket = new TcpListener(IPAddress.Loopback, 0);
        socket.Start();
        var port = ((IPEndPoint)socket.LocalEndpoint).Port;
        socket.Stop();
        return port;
    }

    private static HttpListener Listen(int port, int status, List<Received> received, int requests = 1)
    {
        var listener = new HttpListener();
        listener.Prefixes.Add($"http://127.0.0.1:{port}/");
        listener.Start();
        _ = Task.Run(async () =>
        {
            for (var i = 0; i < requests; i++)
            {
                HttpListenerContext context;
                try { context = await listener.GetContextAsync(); }
                catch (Exception) { return; }

                using var reader = new StreamReader(context.Request.InputStream, Encoding.UTF8);
                var body = await reader.ReadToEndAsync();
                received.Add(new Received(body, context.Request.Headers[HttpWebhookAdapter.SignatureHeader] ?? string.Empty,
                    context.Request.Headers[HttpWebhookAdapter.EventHeader] ?? string.Empty));

                context.Response.StatusCode = status;
                var answer = status == 200 ? "ok" : "the partner is having a bad day";
                var bytes = Encoding.UTF8.GetBytes(answer);
                await context.Response.OutputStream.WriteAsync(bytes);
                context.Response.Close();
            }
        });
        return listener;
    }

    private static async Task<(string ClientId, Guid EndpointId)> SubscribeAsync(HttpClient client, string token, string url)
    {
        var (created, party) = await client.SendAsync(HttpMethod.Post, Clients, new { name = "Red Sea Hotel", nameAr = "فندق البحر الأحمر" }, token: token);
        created.Should().Be(HttpStatusCode.Created);
        var clientId = party["data"]!["id"]!.GetValue<string>();

        var (hookStatus, hook) = await client.SendAsync(HttpMethod.Post, Webhooks, new
        {
            apiClientId = clientId,
            url,
            description = "enrolment events",
            events = new[] { WebhookEvents.EnrollmentCompleted },
        }, token: token);
        hookStatus.Should().Be(HttpStatusCode.Created);
        hook["data"]!["secret"]!.GetValue<string>().Should().NotBeNullOrEmpty("the signing secret is shown once");
        return (clientId, Guid.Parse(hook["data"]!["id"]!.GetValue<string>()));
    }

    private static async Task<Guid> RegisteredEnrollmentAsync(ApiFactory factory)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
        return await db.Enrollments.Where(x => x.Status == EnrollmentStatus.Registered).Select(x => x.Id).FirstAsync();
    }

    [Fact]
    public async Task An_event_is_recorded_with_the_change_and_delivered_signed_and_recorded_as_delivered()
    {
        var port = FreePort();
        var received = new List<Received>();
        using var listener = Listen(port, 200, received);

        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, endpointId) = await SubscribeAsync(client, ceo, $"http://127.0.0.1:{port}/hook");

        var enrollmentId = await RegisteredEnrollmentAsync(factory);
        var (completed, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/complete", new { }, token: ceo);
        completed.Should().Be(HttpStatusCode.OK);

        // The row exists before anything is sent: it was written with the change itself.
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
            var delivery = await db.WebhookDeliveries.SingleAsync(x => x.WebhookEndpointId == endpointId);
            delivery.EventType.Should().Be(WebhookEvents.EnrollmentCompleted);
            delivery.Status.Should().Be(WebhookDeliveryStatus.Pending);
            delivery.Payload.Should().Contain(enrollmentId.ToString());
        }

        await factory.DispatchWebhooksAsync();

        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
            var delivery = await db.WebhookDeliveries.SingleAsync(x => x.WebhookEndpointId == endpointId);
            delivery.Status.Should().Be(WebhookDeliveryStatus.Delivered);
            delivery.ResponseStatus.Should().Be(200);
            delivery.ResponseBody.Should().Be("ok");
            delivery.DeliveredAt.Should().NotBeNull();
            delivery.Attempts.Should().Be(1);
        }

        var got = received.Should().ContainSingle().Subject;
        got.Event.Should().Be(WebhookEvents.EnrollmentCompleted);
        got.Body.Should().Contain(enrollmentId.ToString());

        // The signature the receiver checks: HMAC-SHA256 over "<timestamp>.<body>" with the endpoint's secret.
        var parts = got.Signature.Split(',');
        parts.Should().HaveCount(2);
        var timestamp = long.Parse(parts[0]["t=".Length..]);
        var expected = HttpWebhookAdapter.Sign(await SecretAsync(factory, endpointId), timestamp, got.Body);
        parts[1].Should().Be($"v1={expected}");
    }

    [Fact]
    public async Task A_receiver_that_keeps_failing_is_retried_and_then_recorded_as_failed_with_its_answer()
    {
        var port = FreePort();
        var received = new List<Received>();
        using var listener = Listen(port, 500, received, requests: 20);

        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, endpointId) = await SubscribeAsync(client, ceo, $"http://127.0.0.1:{port}/hook");

        var enrollmentId = await RegisteredEnrollmentAsync(factory);
        await client.SendAsync(HttpMethod.Post, $"/api/v1/enrollments/{enrollmentId}/complete", new { }, token: ceo);

        // Six attempts, each made due by hand so the test does not sit through the 1m/5m/15m/1h/6h backoff.
        for (var attempt = 0; attempt < WebhookDispatchService.MaxAttempts; attempt++)
        {
            await factory.DispatchWebhooksAsync();
            await using var scope = factory.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
            var delivery = await db.WebhookDeliveries.SingleAsync(x => x.WebhookEndpointId == endpointId);
            delivery.NextAttemptAt = DateTime.UtcNow.AddSeconds(-1);
            await db.SaveChangesAsync();
        }

        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
            var delivery = await db.WebhookDeliveries.SingleAsync(x => x.WebhookEndpointId == endpointId);
            delivery.Status.Should().Be(WebhookDeliveryStatus.Failed);
            delivery.Attempts.Should().Be(WebhookDispatchService.MaxAttempts);
            delivery.ResponseStatus.Should().Be(500);
            delivery.ResponseBody.Should().Be("the partner is having a bad day", "the answer is kept so it can be shown to the partner");
            delivery.LastAttemptAt.Should().NotBeNull();
            delivery.DeliveredAt.Should().BeNull();
        }

        received.Should().HaveCountGreaterThanOrEqualTo(WebhookDispatchService.MaxAttempts);
    }

    private static async Task<string> SecretAsync(ApiFactory factory, Guid endpointId)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
        return (await db.WebhookEndpoints.SingleAsync(x => x.Id == endpointId)).Secret;
    }
}
