namespace Aiaetar.Data.Security;

// Column-level protection for personal data (national ID, passport, phone).
public interface IFieldEncryptor
{
    // AES-256-GCM with a fresh nonce: the same value encrypts differently every time, so the column can't be
    // searched. Output is "v{keyVersion}:{base64(nonce|ciphertext|tag)}"; the version lets keys rotate.
    string Encrypt(string plaintext);

    string Decrypt(string stored);

    // Keyed HMAC-SHA256 (hex) of a normalized value: deterministic, so it backs exact-match search and the
    // duplicate check, and useless without the key.
    string Hash(string normalizedValue);
}
