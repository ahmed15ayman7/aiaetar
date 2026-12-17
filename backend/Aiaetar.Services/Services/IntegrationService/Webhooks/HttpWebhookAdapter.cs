using System.Net.Http;
using System.Security.Cryptography;
using System.Text;

using Microsoft.Extensions.Logging;

namespace Aiaetar.Services.Services.IntegrationService.Webhooks;

// Posts the event as JSON, signed so the receiver can tell a real call from anyone who found the URL:
//   X-Aiaetar-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<body>" with the endpoint's secret>
// The receiver recomputes it over the raw body; nothing else about the request is trusted.
public class HttpWebhookAdapter(HttpClient http, ILogger<HttpWebhookAdapter> logger) : IIntegrationAdapter
{
    public const string SignatureHeader = "X-Aiaetar-Signature";
    public const string EventHeader = "X-Aiaetar-Event";
    public const string DeliveryHeader = "X-Aiaetar-Delivery";

    private const int BodyKept = 2000;

    public string Name => "webhook";

    public async Task<AdapterResponse> SendAsync(WebhookMessage message, CancellationToken cancellationToken = default)
    {
        var timestamp = new DateTimeOffset(message.OccurredAt, TimeSpan.Zero).ToUnixTimeSeconds();
        var signature = Sign(message.SigningSecret, timestamp, message.Payload);

        using var request = new HttpRequestMessage(HttpMethod.Post, message.Url)
        {
            Content = new StringContent(message.Payload, Encoding.UTF8, "application/json"),
        };
        request.Headers.TryAddWithoutValidation(SignatureHeader, $"t={timestamp},v1={signature}");
        request.Headers.TryAddWithoutValidation(EventHeader, message.EventType);
        request.Headers.TryAddWithoutValidation(DeliveryHeader, message.DeliveryId.ToString());

        try
        {
            using var response = await http.SendAsync(request, cancellationToken);
            var body = await response.Content.ReadAsStringAsync(cancellationToken);
            return AdapterResponse.FromStatus((int)response.StatusCode, Trim(body));
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            // A receiver that is down or too slow is a failed attempt, not a broken job.
            logger.LogWarning(ex, "Webhook {DeliveryId} to {Url} did not answer", message.DeliveryId, message.Url);
            return AdapterResponse.Failed(ex.Message);
        }
    }

    public static string Sign(string secret, long timestamp, string payload)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes($"{timestamp}.{payload}"));
        return Convert.ToHexStringLower(hash);
    }

    private static string Trim(string body) => body.Length <= BodyKept ? body : body[..BodyKept];
}
