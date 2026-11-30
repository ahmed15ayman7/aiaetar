using System.Globalization;
using System.Text;

using Aiaetar.Data.Security;

namespace Aiaetar.Services.Services.NotificationService;

// Signed links that need no table: "{payload}.{signature}", where the payload is purpose, id and expiry, and the
// signature an HMAC with the field-encryption HMAC key. They survive restarts and need nothing stored, and a
// token for one purpose is useless for another.
public sealed class LinkTokens(IFieldEncryptor encryptor, TimeProvider timeProvider)
{
    public const string Unsubscribe = "unsubscribe";
    public const string NotMe = "not-me";
    public const string LostCertificates = "lost-certificates";

    public string Create(string purpose, Guid id, TimeSpan? lifetime = null)
    {
        var expires = lifetime is { } span ? timeProvider.GetUtcNow().Add(span).ToUnixTimeSeconds() : 0;
        var payload = Encode($"{purpose}|{id:N}|{expires}");
        return $"{payload}.{Sign(payload)}";
    }

    // The id, if the token is ours, for this purpose, and not expired.
    public Guid? Read(string purpose, string? token)
    {
        if (string.IsNullOrWhiteSpace(token) || token.Length > 300 || token.Split('.') is not [var payload, var signature])
            return null;
        if (!CryptographicEquals(Sign(payload), signature) || Decode(payload)?.Split('|') is not [var p, var id, var expires])
            return null;
        if (p != purpose || !Guid.TryParseExact(id, "N", out var parsed) || !long.TryParse(expires, NumberStyles.None, CultureInfo.InvariantCulture, out var unix))
            return null;
        return unix == 0 || unix > timeProvider.GetUtcNow().ToUnixTimeSeconds() ? parsed : null;
    }

    private string Sign(string payload) => encryptor.Hash($"link:{payload}")[..32];

    private static bool CryptographicEquals(string a, string b) =>
        System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(a), Encoding.ASCII.GetBytes(b));

    private static string Encode(string value) =>
        Convert.ToBase64String(Encoding.UTF8.GetBytes(value)).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static string? Decode(string value)
    {
        try
        {
            var base64 = value.Replace('-', '+').Replace('_', '/');
            return Encoding.UTF8.GetString(Convert.FromBase64String(base64.PadRight(base64.Length + (4 - base64.Length % 4) % 4, '=')));
        }
        catch (FormatException)
        {
            return null;
        }
    }
}
