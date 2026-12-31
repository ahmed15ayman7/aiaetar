using System.Reflection;

namespace Aiaetar.Services.Services.CertificatePdfService;

// Fonts and the seal, embedded in this assembly and inlined into the certificate HTML as data URIs.
public static class CertificateAssets
{
    private static readonly Assembly Assembly = typeof(CertificateAssets).Assembly;

    public static readonly Lazy<byte[]> SealPng = new(() => Read("Images.seal.png"));

    public static readonly Lazy<string> Seal = new(() => $"data:image/png;base64,{Convert.ToBase64String(SealPng.Value)}");

    // The NQI and EOS marks, as they appear on the award certificate.
    public static readonly Lazy<byte[]> NqiEosPng = new(() => Read("Images.nqi-eos.png"));

    public static readonly Lazy<string> NqiEos = new(() => $"data:image/png;base64,{Convert.ToBase64String(NqiEosPng.Value)}");

    // The same marks on a transparent ground, for the reports' navy and gold.
    public static readonly Lazy<string> NqiEosMark = new(() => DataUri("Images.nqi-eos-mark.png", "image/png"));

    // The same marks as a card with a transparent outside, for the facility qualification certificate's navy panel.
    public static readonly Lazy<string> NqiEosCard = new(() => DataUri("Images.nqi-eos-card.png", "image/png"));

    // The institute's own ISO 50001 qualification badge, cut out of its picture.
    public static readonly Lazy<string> Iso50001Badge = new(() => DataUri("Images.iso-50001-badge.png", "image/png"));

    public static readonly Lazy<string> MarriottResidences = new(() => DataUri("Images.marriott-residences-heliopolis.jpg", "image/jpeg"));

    // The English facility qualification certificate's own typefaces.
    public static readonly Lazy<string> EnglishFontFaces = new(() => string.Join('\n',
        Face("Marcellus", 400, "marcellus-latin-400"),
        Face("Open Sans", 400, "open-sans-latin-400"), Face("Open Sans", 700, "open-sans-latin-700")));

    public static readonly Lazy<string> FontFaces = new(() => string.Join('\n',
        Face("Cairo", 400, "cairo-arabic-400"), Face("Cairo", 700, "cairo-arabic-700"),
        Face("Cairo", 400, "cairo-latin-400"), Face("Cairo", 700, "cairo-latin-700"),
        Face("Amiri", 400, "amiri-arabic-400"), Face("Amiri", 700, "amiri-arabic-700"),
        Face("Amiri", 400, "amiri-latin-400"), Face("Amiri", 700, "amiri-latin-700")));

    private static string Face(string family, int weight, string file) =>
        $"@font-face{{font-family:'{family}';font-weight:{weight};font-style:normal;src:url({DataUri($"Fonts.{file}-normal.woff2", "font/woff2")}) format('woff2');}}";

    private static string DataUri(string resource, string contentType) => $"data:{contentType};base64,{Convert.ToBase64String(Read(resource))}";

    private static byte[] Read(string resource)
    {
        var name = $"{Assembly.GetName().Name}.Assets.{resource}";
        using var stream = Assembly.GetManifestResourceStream(name) ?? throw new InvalidOperationException($"Missing embedded asset {name}.");
        using var memory = new MemoryStream();
        stream.CopyTo(memory);
        return memory.ToArray();
    }
}
