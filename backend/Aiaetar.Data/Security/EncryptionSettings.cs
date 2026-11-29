namespace Aiaetar.Data.Security;

public class EncryptionSettings
{
    public const string SectionName = "Encryption";

    // Secrets: user-secrets locally, Encryption__Keys__1 / Encryption__HmacKey environment variables when deployed.
    // Each key is 32 random bytes, base64. Old versions stay listed so existing rows still decrypt.
    public Dictionary<string, string> Keys { get; set; } = [];
    public int CurrentKeyVersion { get; set; } = 1;
    public string HmacKey { get; set; } = string.Empty;
}
