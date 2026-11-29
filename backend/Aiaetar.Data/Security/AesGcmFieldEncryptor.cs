using System.Security.Cryptography;
using System.Text;

using Microsoft.Extensions.Options;

namespace Aiaetar.Data.Security;

// Stateless and thread-safe: registered as a Singleton. Keys are read on first use, so design-time tooling
// (dotnet ef) can build the model without them.
public sealed class AesGcmFieldEncryptor(IOptions<EncryptionSettings> options) : IFieldEncryptor
{
    private const int NonceSize = 12;
    private const int TagSize = 16;

    private readonly Lazy<(Dictionary<int, byte[]> Keys, int Current, byte[] Hmac)> _keys = new(() => Load(options.Value));

    public string Encrypt(string plaintext)
    {
        var (keys, current, _) = _keys.Value;
        var data = Encoding.UTF8.GetBytes(plaintext);
        var output = new byte[NonceSize + data.Length + TagSize];
        var nonce = output.AsSpan(0, NonceSize);
        RandomNumberGenerator.Fill(nonce);

        using var aes = new AesGcm(keys[current], TagSize);
        aes.Encrypt(nonce, data, output.AsSpan(NonceSize, data.Length), output.AsSpan(NonceSize + data.Length, TagSize));
        return $"v{current}:{Convert.ToBase64String(output)}";
    }

    public string Decrypt(string stored)
    {
        var separator = stored.IndexOf(':');
        if (separator < 2 || stored[0] != 'v' || !int.TryParse(stored.AsSpan(1, separator - 1), out var version))
            throw new CryptographicException("Encrypted value has no key version prefix.");

        var (keys, _, _) = _keys.Value;
        if (!keys.TryGetValue(version, out var key))
            throw new CryptographicException($"Encryption key version {version} is not configured.");

        var input = Convert.FromBase64String(stored[(separator + 1)..]);
        var length = input.Length - NonceSize - TagSize;
        var plaintext = new byte[length];

        using var aes = new AesGcm(key, TagSize);
        aes.Decrypt(input.AsSpan(0, NonceSize), input.AsSpan(NonceSize, length), input.AsSpan(NonceSize + length, TagSize), plaintext);
        return Encoding.UTF8.GetString(plaintext);
    }

    public string Hash(string normalizedValue) =>
        Convert.ToHexStringLower(HMACSHA256.HashData(_keys.Value.Hmac, Encoding.UTF8.GetBytes(normalizedValue)));

    private static (Dictionary<int, byte[]>, int, byte[]) Load(EncryptionSettings settings)
    {
        var keys = settings.Keys.ToDictionary(k => int.Parse(k.Key), k => Decode(k.Value, $"Encryption:Keys:{k.Key}"));
        if (!keys.ContainsKey(settings.CurrentKeyVersion))
            throw new InvalidOperationException(
                $"Encryption:Keys:{settings.CurrentKeyVersion} (the current key version) is not set. Set it with dotnet user-secrets or an environment variable.");

        return (keys, settings.CurrentKeyVersion, Decode(settings.HmacKey, "Encryption:HmacKey"));
    }

    private static byte[] Decode(string base64, string name)
    {
        var bytes = string.IsNullOrWhiteSpace(base64) ? [] : Convert.FromBase64String(base64);
        return bytes.Length == 32
            ? bytes
            : throw new InvalidOperationException($"{name} must be 32 random bytes in base64 (openssl rand -base64 32).");
    }
}
