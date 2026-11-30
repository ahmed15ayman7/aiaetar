using System.Reflection;

namespace Aiaetar.Services.Services.CertificatePdfService;

// Fonts and the seal, embedded in this assembly and inlined into the certificate HTML as data URIs.
internal static class CertificateAssets
{
    private static readonly Assembly Assembly = typeof(CertificateAssets).Assembly;

    public static readonly Lazy<string> Seal = new(() => DataUri("Images.seal.png", "image/png"));

    public static readonly Lazy<string> FontFaces = new(() => string.Join('\n',
        Face("Cairo", 400, "cairo-arabic-400"), Face("Cairo", 700, "cairo-arabic-700"),
        Face("Cairo", 400, "cairo-latin-400"), Face("Cairo", 700, "cairo-latin-700"),
        Face("Amiri", 400, "amiri-arabic-400"), Face("Amiri", 700, "amiri-arabic-700"),
        Face("Amiri", 400, "amiri-latin-400"), Face("Amiri", 700, "amiri-latin-700")));

    private static string Face(string family, int weight, string file) =>
        $"@font-face{{font-family:'{family}';font-weight:{weight};font-style:normal;src:url({DataUri($"Fonts.{file}-normal.woff2", "font/woff2")}) format('woff2');}}";

    private static string DataUri(string resource, string contentType)
    {
        var name = $"{Assembly.GetName().Name}.Assets.{resource}";
        using var stream = Assembly.GetManifestResourceStream(name) ?? throw new InvalidOperationException($"Missing embedded asset {name}.");
        using var memory = new MemoryStream();
        stream.CopyTo(memory);
        return $"data:{contentType};base64,{Convert.ToBase64String(memory.ToArray())}";
    }
}
