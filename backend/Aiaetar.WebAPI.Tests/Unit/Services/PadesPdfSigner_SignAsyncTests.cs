using System.Formats.Asn1;
using System.Security.Cryptography;
using System.Security.Cryptography.Pkcs;
using System.Text;
using System.Text.RegularExpressions;

using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Hosting.Internal;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

using Aiaetar.Services.Services.CertificatePdfService;
using Aiaetar.Services.Settings;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

public partial class PadesPdfSigner_SignAsyncTests
{
    [Fact]
    public async Task The_signature_is_CAdES_and_covers_every_byte_outside_itself()
    {
        var (signer, provider) = CreateSigner();
        var pdf = await new FakePdfRenderer().RenderAsync("<html></html>", TestContext.Current.CancellationToken);

        var signed = await signer.SignAsync(pdf);
        var (content, signature) = Split(signed);
        var cms = new SignedCms(new ContentInfo(content), detached: true);
        cms.Decode(signature);

        Encoding.Latin1.GetString(signed).Should().Contain("/SubFilter/ETSI.CAdES.detached");
        var check = () => cms.CheckSignature(verifySignatureOnly: true);
        check.Should().NotThrow();
        cms.SignerInfos[0].Certificate!.Thumbprint.Should().Be(provider.Certificate.Thumbprint);
        cms.SignerInfos[0].SignedAttributes.Cast<CryptographicAttributeObject>()
            .Should().Contain(a => a.Oid.Value == "1.2.840.113549.1.9.16.2.47", "PAdES needs the ESS signing-certificate-v2 attribute");
    }

    [Fact]
    public async Task A_pdf_that_is_already_signed_is_refused_instead_of_broken()
    {
        var (signer, _) = CreateSigner();
        var signed = await signer.SignAsync(await new FakePdfRenderer().RenderAsync("<html></html>", TestContext.Current.CancellationToken));

        await signer.Invoking(s => s.SignAsync(signed)).Should().ThrowAsync<InvalidOperationException>();
    }

    [Fact]
    public async Task Changing_one_byte_after_signing_breaks_the_signature()
    {
        var (signer, _) = CreateSigner();
        var signed = await signer.SignAsync(await new FakePdfRenderer().RenderAsync("<html></html>", TestContext.Current.CancellationToken));

        var (content, signature) = Split(signed);
        content[content.Length / 3] ^= 0x01;
        var cms = new SignedCms(new ContentInfo(content), detached: true);
        cms.Decode(signature);

        var check = () => cms.CheckSignature(verifySignatureOnly: true);
        check.Should().Throw<CryptographicException>();
    }

    private static (PadesPdfSigner Signer, SigningCertificateProvider Provider) CreateSigner()
    {
        var settings = Options.Create(new SigningSettings());
        var environment = new HostingEnvironment { EnvironmentName = "Testing" };
        var provider = new SigningCertificateProvider(settings, environment, NullLogger<SigningCertificateProvider>.Instance);
        return (new PadesPdfSigner(provider, settings), provider);
    }

    // The bytes the signature covers (ByteRange) and the signature itself (the hex in /Contents).
    private static (byte[] Content, byte[] Signature) Split(byte[] pdf)
    {
        var text = Encoding.Latin1.GetString(pdf);
        var range = ByteRangePattern().Matches(text)[^1];
        var (a, b, c, d) = (int.Parse(range.Groups[1].Value), int.Parse(range.Groups[2].Value), int.Parse(range.Groups[3].Value), int.Parse(range.Groups[4].Value));
        byte[] content = [.. pdf.AsSpan(a, b), .. pdf.AsSpan(c, d)];
        // /Contents is zero-padded to the reserved size: keep exactly the DER-encoded CMS structure.
        var padded = Convert.FromHexString(text.Substring(a + b + 1, c - (a + b) - 2));
        AsnDecoder.ReadEncodedValue(padded, AsnEncodingRules.BER, out _, out _, out var length);
        return (content, padded[..length]);
    }

    [GeneratedRegex(@"/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]")]
    private static partial Regex ByteRangePattern();
}
