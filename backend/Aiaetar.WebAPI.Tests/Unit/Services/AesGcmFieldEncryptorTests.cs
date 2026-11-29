using System.Security.Cryptography;

using Microsoft.Extensions.Options;

using Aiaetar.Data.Security;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

public class AesGcmFieldEncryptorTests
{
    private static AesGcmFieldEncryptor Create(int current = 1, params (int Version, string Key)[] keys) =>
        new(Options.Create(new EncryptionSettings
        {
            CurrentKeyVersion = current,
            Keys = (keys.Length == 0 ? [(1, TestKeys.EncryptionKey)] : keys).ToDictionary(k => k.Version.ToString(), k => k.Key),
            HmacKey = TestKeys.HmacKey,
        }));

    [Fact]
    public void Round_trips_and_never_repeats_a_ciphertext()
    {
        var encryptor = Create();

        var first = encryptor.Encrypt("29506152101238");
        var second = encryptor.Encrypt("29506152101238");

        first.Should().StartWith("v1:").And.NotContain("29506152101238");
        second.Should().NotBe(first, "a fresh nonce per value hides equal values");
        encryptor.Decrypt(first).Should().Be("29506152101238");
    }

    [Fact]
    public void A_tampered_value_is_rejected()
    {
        var encryptor = Create();
        var stored = encryptor.Encrypt("+201005554433");
        var bytes = Convert.FromBase64String(stored[3..]);
        bytes[^1] ^= 0xFF;

        var act = () => encryptor.Decrypt("v1:" + Convert.ToBase64String(bytes));

        act.Should().Throw<CryptographicException>();
    }

    [Fact]
    public void Old_rows_still_decrypt_after_the_key_rotates()
    {
        var oldKey = TestKeys.EncryptionKey;
        var newKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        var stored = Create(1, (1, oldKey)).Encrypt("A12345678");

        var rotated = Create(2, (1, oldKey), (2, newKey));

        rotated.Decrypt(stored).Should().Be("A12345678");
        rotated.Encrypt("A12345678").Should().StartWith("v2:");
    }

    [Fact]
    public void Hash_is_deterministic_and_keyed()
    {
        var encryptor = Create();

        encryptor.Hash("NationalId:29506152101238").Should().Be(encryptor.Hash("NationalId:29506152101238"));
        encryptor.Hash("NationalId:29506152101238").Should().NotBe(Convert.ToHexStringLower(SHA256.HashData("NationalId:29506152101238"u8)));
    }
}
