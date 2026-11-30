namespace Aiaetar.Services.Services.VerificationService;

// Cache keys for the public verification page, in one place so every writer clears the same key.
public static class VerificationCacheKeys
{
    public static string Code(string verifyCode) => $"aiaetar:verify:code:{verifyCode}";

    public static string Failures(string clientKey) => $"aiaetar:verify:failures:{clientKey}";
}
