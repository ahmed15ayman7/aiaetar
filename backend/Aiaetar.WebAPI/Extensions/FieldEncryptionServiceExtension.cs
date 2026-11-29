using Aiaetar.Data.Security;

namespace Aiaetar.WebAPI.Extensions;

public static class FieldEncryptionServiceExtension
{
    // AES-256-GCM for national ID, passport and phone columns, plus the HMAC behind their exact-match search.
    // The keys live outside the database: user-secrets locally, environment variables when deployed.
    public static IServiceCollection AddFieldEncryption(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<EncryptionSettings>()
            .Bind(configuration.GetSection(EncryptionSettings.SectionName))
            .Validate(
                s => s.Keys.ContainsKey(s.CurrentKeyVersion.ToString()) && !string.IsNullOrWhiteSpace(s.HmacKey),
                "Encryption:Keys:<CurrentKeyVersion> and Encryption:HmacKey must be set (32 random bytes each, base64).")
            .ValidateOnStart();

        services.AddSingleton<IFieldEncryptor, AesGcmFieldEncryptor>();
        return services;
    }
}
