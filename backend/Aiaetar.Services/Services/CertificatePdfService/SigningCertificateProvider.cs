using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;

using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.CertificatePdfService;

// Loads the signing certificate once (Singleton). In Development and Testing with nothing configured it makes a
// throwaway self-signed one, so PDFs can be produced locally; it changes on every restart, which is fine there.
public sealed class SigningCertificateProvider(
    IOptions<SigningSettings> options,
    IHostEnvironment environment,
    ILogger<SigningCertificateProvider> logger) : IDisposable
{
    private readonly Lazy<X509Certificate2> _certificate = new(() => Load(options.Value, environment, logger));

    public X509Certificate2 Certificate => _certificate.Value;

    public void Dispose()
    {
        if (_certificate.IsValueCreated)
            _certificate.Value.Dispose();
    }

    private static X509Certificate2 Load(SigningSettings settings, IHostEnvironment environment, ILogger logger)
    {
        if (!string.IsNullOrWhiteSpace(settings.PfxBase64))
        {
            var certificate = X509CertificateLoader.LoadPkcs12(Convert.FromBase64String(settings.PfxBase64), settings.PfxPassword);
            if (!certificate.HasPrivateKey)
                throw new InvalidOperationException("Signing:PfxBase64 has no private key.");
            logger.LogInformation("Signing with {Subject}, valid until {NotAfter:yyyy-MM-dd}", certificate.Subject, certificate.NotAfter);
            return certificate;
        }

        if (!environment.IsDevelopment() && !environment.IsEnvironment("Testing"))
            throw new InvalidOperationException("Signing:PfxBase64 is not set. See backend/README.md for creating the institute's signing certificate.");

        logger.LogWarning("No signing certificate configured: using a temporary self-signed one (development only)");
        using var rsa = RSA.Create(3072);
        var request = new CertificateRequest("CN=AIAETAR Development Signing, O=AIAETAR, C=EG", rsa, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
        request.CertificateExtensions.Add(new X509KeyUsageExtension(X509KeyUsageFlags.DigitalSignature | X509KeyUsageFlags.NonRepudiation, critical: true));
        using var generated = request.CreateSelfSigned(DateTimeOffset.UtcNow.AddDays(-1), DateTimeOffset.UtcNow.AddYears(1));
        return X509CertificateLoader.LoadPkcs12(generated.Export(X509ContentType.Pkcs12, "dev"), "dev");
    }
}
