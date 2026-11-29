namespace Aiaetar.WebAPI.Tests.Common;

// Fixed test-only keys (32 bytes each). Never used outside tests.
public static class TestKeys
{
    public static readonly string EncryptionKey = Convert.ToBase64String(Enumerable.Range(1, 32).Select(i => (byte)i).ToArray());
    public static readonly string HmacKey = Convert.ToBase64String(Enumerable.Range(101, 32).Select(i => (byte)i).ToArray());
}
