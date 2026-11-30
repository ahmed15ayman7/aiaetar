using System.Net.Http.Json;

using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.VerificationService;

// Typed HttpClient (registered with AddHttpClient). Cloudflare's siteverify endpoint decides whether the token the
// page's widget produced is real.
public sealed class TurnstileVerifier(HttpClient http, IOptions<VerificationSettings> options, ILogger<TurnstileVerifier> logger) : ITurnstileVerifier
{
    private const string Endpoint = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

    public bool IsEnabled => !string.IsNullOrWhiteSpace(options.Value.TurnstileSecretKey);

    public async Task<bool> VerifyAsync(string token, string? remoteIp, CancellationToken cancellationToken = default)
    {
        var form = new Dictionary<string, string> { ["secret"] = options.Value.TurnstileSecretKey!, ["response"] = token };
        if (remoteIp is not null)
            form["remoteip"] = remoteIp;

        using var response = await http.PostAsync(Endpoint, new FormUrlEncodedContent(form), cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            // Cloudflare unreachable: refuse rather than wave everyone through while someone is guessing.
            logger.LogWarning("Turnstile verification returned {StatusCode}", (int)response.StatusCode);
            return false;
        }

        var result = await response.Content.ReadFromJsonAsync<SiteVerifyResponse>(cancellationToken);
        return result?.Success == true;
    }

    private sealed record SiteVerifyResponse(bool Success);
}
