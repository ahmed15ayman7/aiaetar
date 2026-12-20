using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Tests.Common;

public static class ApiClient
{
    public const string Password = MockDataSeeder.DevPassword;

    public static async Task<(HttpStatusCode Status, JsonNode Body)> SendAsync(
        this HttpClient client, HttpMethod method, string url, object? body = null, string? token = null,
        IReadOnlyDictionary<string, string>? headers = null)
    {
        using var request = new HttpRequestMessage(method, url);
        foreach (var (name, value) in headers ?? new Dictionary<string, string>())
            request.Headers.TryAddWithoutValidation(name, value);
        if (body is not null)
            request.Content = JsonContent.Create(body);
        if (token is not null)
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await client.SendAsync(request, TestContext.Current.CancellationToken);
        var text = await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken);
        return (response.StatusCode, string.IsNullOrEmpty(text) ? new JsonObject() : JsonNode.Parse(text)!);
    }

    // A multipart form, as the upload endpoints take it: fields plus an optional "file" part.
    public static async Task<(HttpStatusCode Status, JsonNode Body)> SendFormAsync(
        this HttpClient client, string url, IReadOnlyDictionary<string, string> fields, byte[]? file = null, string fileName = "receipt.png",
        string? token = null, IReadOnlyDictionary<string, string>? headers = null)
    {
        using var form = new MultipartFormDataContent();
        foreach (var (name, value) in fields)
            form.Add(new StringContent(value), name);
        if (file is not null)
            form.Add(new ByteArrayContent(file), "file", fileName);

        using var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = form };
        if (token is not null)
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        foreach (var (name, value) in headers ?? new Dictionary<string, string>())
            request.Headers.Add(name, value);

        var response = await client.SendAsync(request, TestContext.Current.CancellationToken);
        var text = await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken);
        return (response.StatusCode, string.IsNullOrEmpty(text) ? new JsonObject() : JsonNode.Parse(text)!);
    }

    // Raw response, for downloads.
    public static async Task<HttpResponseMessage> GetRawAsync(this HttpClient client, string url, string? token = null)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        if (token is not null)
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return await client.SendAsync(request, TestContext.Current.CancellationToken);
    }

    // Raw response to a JSON POST, for downloads that carry a 2FA code.
    public static async Task<HttpResponseMessage> PostRawAsync(this HttpClient client, string url, object body, string? token = null)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(body) };
        if (token is not null)
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return await client.SendAsync(request, TestContext.Current.CancellationToken);
    }

    public static string ErrorCode(this JsonNode body) => body["errorCode"]?.GetValue<string>() ?? string.Empty;

    // Signs in an account without 2FA; returns its access and refresh tokens.
    public static async Task<(string Access, string Refresh)> LoginAsync(this HttpClient client, string email)
    {
        var (status, body) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login", new { email, password = Password });
        if (status != HttpStatusCode.OK)
            throw new InvalidOperationException($"Login of {email} failed: {status} {body.ToJsonString()}");
        var tokens = body["data"]!["tokens"]!;
        return (tokens["accessToken"]!.GetValue<string>(), tokens["refreshToken"]!.GetValue<string>());
    }

    // Signs in the seeded CEO, who has 2FA on with a known authenticator key.
    public static async Task<(string Access, string Refresh)> LoginCeoAsync(this HttpClient client)
    {
        var (_, login) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login",
            new { email = "ceo@dev.aiaetar.local", password = Password });
        var challenge = login["data"]!["challengeToken"]!.GetValue<string>();
        var (status, body) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/2fa",
            new { challengeToken = challenge, code = Totp.Now(MockDataSeeder.DevAuthenticatorKey) });
        if (status != HttpStatusCode.OK)
            throw new InvalidOperationException($"CEO 2FA failed: {status} {body.ToJsonString()}");
        var tokens = body["data"]!["tokens"]!;
        return (tokens["accessToken"]!.GetValue<string>(), tokens["refreshToken"]!.GetValue<string>());
    }

    public static JsonSerializerOptions Json { get; } = new(JsonSerializerDefaults.Web);
}

// RFC 6238 TOTP (SHA-1, 30 s, 6 digits): what an authenticator app shows for a base32 key.
public static class Totp
{
    public static string Now(string base32Key)
    {
        var key = Base32Decode(base32Key.Replace(" ", string.Empty).ToUpperInvariant());
        var counter = BitConverter.GetBytes(DateTimeOffset.UtcNow.ToUnixTimeSeconds() / 30);
        if (BitConverter.IsLittleEndian)
            Array.Reverse(counter);

        var hash = HMACSHA1.HashData(key, counter);
        var offset = hash[^1] & 0x0F;
        var binary = ((hash[offset] & 0x7F) << 24) | (hash[offset + 1] << 16) | (hash[offset + 2] << 8) | hash[offset + 3];
        return (binary % 1_000_000).ToString("D6");
    }

    private static byte[] Base32Decode(string input)
    {
        const string alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
        var output = new List<byte>();
        int buffer = 0, bits = 0;
        foreach (var c in input.TrimEnd('='))
        {
            buffer = (buffer << 5) | alphabet.IndexOf(c);
            bits += 5;
            if (bits >= 8)
            {
                output.Add((byte)(buffer >> (bits - 8)));
                bits -= 8;
            }
        }

        return [.. output];
    }
}
