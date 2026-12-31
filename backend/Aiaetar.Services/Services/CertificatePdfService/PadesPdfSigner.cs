using System.Formats.Asn1;
using System.Security.Cryptography;
using System.Security.Cryptography.Pkcs;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using System.Text.RegularExpressions;

using Microsoft.Extensions.Options;
using PdfSharp.Pdf.IO;
using PdfSharp.Pdf.Signatures;

using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.CertificatePdfService;

// PAdES baseline B-B: a CAdES detached CMS signature with the ESS signing-certificate-v2 attribute, under
// SubFilter ETSI.CAdES.detached. PDFsharp (6.2.x, MIT) lays out the signature dictionary, byte range and space;
// this class then writes the CAdES signature itself, because PDFsharp only produces the older adbe.pkcs7.detached.
// Stateless; the certificate comes from the Singleton provider.
public sealed partial class PadesPdfSigner(SigningCertificateProvider certificates, IOptions<SigningSettings> options) : IPdfSigner
{
    private static readonly byte[] PdfSharpSubFilter = Encoding.Latin1.GetBytes("/SubFilter/adbe.pkcs7.detached");
    private static readonly byte[] PadesSubFilter = Encoding.Latin1.GetBytes("/SubFilter/ETSI.CAdES.detached"); // same length

    public async Task<byte[]> SignAsync(byte[] pdf)
    {
        var certificate = certificates.Certificate;

        // 1. Let PDFsharp write the signature field, the /ByteRange and a reserved /Contents slot.
        byte[] laidOut;
        using (var input = new MemoryStream(pdf, writable: false))
        using (var document = PdfReader.Open(input, PdfDocumentOpenMode.Modify))
        {
            DigitalSignatureHandler.ForDocument(document, new SpaciousSigner(new PdfSharpDefaultSigner(certificate, PdfMessageDigestType.SHA256)),
                new DigitalSignatureOptions { Reason = options.Value.Reason, Location = options.Value.Location, AppName = "AIAETAR" });
            using var output = new MemoryStream();
            await document.SaveAsync(output);
            laidOut = output.ToArray();
        }

        // 2. Declare PAdES. The SubFilter lies inside the signed range, so this happens before signing.
        var at = laidOut.AsSpan().IndexOf(PdfSharpSubFilter);
        if (at < 0)
            throw new InvalidOperationException("Signature dictionary not found in the laid-out PDF.");
        PadesSubFilter.CopyTo(laidOut, at);

        // 3. Sign exactly the byte range PDFsharp declared (everything except the /Contents slot).
        // An uploaded file may bring a signature of its own: rewriting the file broke it, and its range is not ours.
        var ranges = ByteRangePattern().Matches(Encoding.Latin1.GetString(laidOut));
        if (ranges.Count != 1)
            throw new InvalidOperationException("The PDF is already signed.");
        var match = ranges[0];
        var (offset1, length1, offset2, length2) = (int.Parse(match.Groups[1].Value), int.Parse(match.Groups[2].Value),
            int.Parse(match.Groups[3].Value), int.Parse(match.Groups[4].Value));
        var signedBytes = new byte[length1 + length2];
        Array.Copy(laidOut, offset1, signedBytes, 0, length1);
        Array.Copy(laidOut, offset2, signedBytes, length1, length2);

        var hex = Convert.ToHexString(CreateCadesSignature(signedBytes, certificate));
        var slot = offset2 - (offset1 + length1) - 2; // between '<' and '>'
        if (hex.Length > slot)
            throw new InvalidOperationException($"The signature ({hex.Length / 2} bytes) doesn't fit its reserved space ({slot / 2} bytes).");

        Encoding.Latin1.GetBytes(hex.PadRight(slot, '0')).CopyTo(laidOut, offset1 + length1 + 1);
        return laidOut;
    }

    private static byte[] CreateCadesSignature(byte[] content, X509Certificate2 certificate)
    {
        var signer = new CmsSigner(SubjectIdentifierType.IssuerAndSerialNumber, certificate)
        {
            DigestAlgorithm = new Oid("2.16.840.1.101.3.4.2.1"), // SHA-256
            IncludeOption = X509IncludeOption.EndCertOnly,
        };

        // ESS signing-certificate-v2 (RFC 5035): binds the signature to this exact certificate. Required by CAdES/PAdES.
        // ESSCertIDv2 with the default hash algorithm (SHA-256) and no issuerSerial.
        var writer = new AsnWriter(AsnEncodingRules.DER);
        using (writer.PushSequence())          // SigningCertificateV2
        using (writer.PushSequence())          // certs SEQUENCE OF
        using (writer.PushSequence())          // ESSCertIDv2
            writer.WriteOctetString(SHA256.HashData(certificate.RawData));
        signer.SignedAttributes.Add(new AsnEncodedData(new Oid("1.2.840.113549.1.9.16.2.47"), writer.Encode()));

        var cms = new SignedCms(new ContentInfo(content), detached: true);
        cms.ComputeSignature(signer);
        return cms.Encode();
    }

    [GeneratedRegex(@"/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]")]
    private static partial Regex ByteRangePattern();

    // Reserves room for the larger CAdES signature; PDFsharp's own signature is computed and then replaced.
    private sealed class SpaciousSigner(IDigitalSigner inner) : IDigitalSigner
    {
        public string CertificateName => inner.CertificateName;
        public async Task<int> GetSignatureSizeAsync() => await inner.GetSignatureSizeAsync() + 4096;
        public Task<byte[]> GetSignatureAsync(Stream stream) => inner.GetSignatureAsync(stream);
    }
}
