using System.Security.Cryptography;
using System.Text;

namespace Aiaetar.Services.Services.IntegrationService;

// The shape of a partner key and the only two things kept about it.
//
//   aia_<prefix>_<secret>
//
// The prefix is 12 characters from an alphabet without look-alikes, and it is stored in clear so a key can be found in
// one indexed read and recognised on the admin screen. The secret is 32 bytes of randomness; the database keeps only
// the SHA-256 of the whole key, so a copy of the database hands nobody a working key. A fast hash is deliberate: 256
// bits of randomness cannot be brute-forced, and every partner request pays for the comparison.
public static class ApiKeyFormat
{
    public const string Scheme = "ApiKey";
    public const string Prefix = "aia_";

    // No 0/O/1/I/L/U: a key gets read aloud and copied by hand.
    private const string Alphabet = "ABCDEFGHJKMNPQRSTVWXYZ23456789";

    public const int PrefixLength = 12;
    public const int SecretLength = 52;

    public static (string Key, string Prefix, string Hash) Create()
    {
        var prefix = RandomChars(PrefixLength);
        var key = $"{ApiKeyFormat.Prefix}{prefix}_{RandomChars(SecretLength)}";
        return (key, prefix, Hash(key));
    }

    public static string Hash(string key) =>
        Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(key)));

    // The prefix of a presented key, or null when it is not even shaped like one. Nothing is looked up for a string
    // that cannot be a key.
    public static string? PrefixOf(string? presented)
    {
        if (string.IsNullOrWhiteSpace(presented)) return null;
        var key = presented.Trim();
        if (!key.StartsWith(Prefix, StringComparison.Ordinal)) return null;
        var rest = key[Prefix.Length..];
        var separator = rest.IndexOf('_');
        if (separator != PrefixLength) return null;
        var prefix = rest[..separator];
        var secret = rest[(separator + 1)..];
        if (secret.Length != SecretLength) return null;
        return prefix.All(c => Alphabet.Contains(c, StringComparison.Ordinal)) ? prefix : null;
    }

    // Constant-time: a wrong key must not be distinguishable from a wrong key by how long the answer took.
    public static bool Matches(string presented, string storedHash)
    {
        var presentedHash = Convert.FromBase64String(Hash(presented));
        var stored = Convert.FromBase64String(storedHash);
        return presentedHash.Length == stored.Length && CryptographicOperations.FixedTimeEquals(presentedHash, stored);
    }

    private static string RandomChars(int length)
    {
        var buffer = new byte[length];
        RandomNumberGenerator.Fill(buffer);
        var chars = new char[length];
        for (var i = 0; i < length; i++) chars[i] = Alphabet[buffer[i] % Alphabet.Length];
        return new string(chars);
    }
}
