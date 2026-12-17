using System.Globalization;
using System.Text;

using QRCoder;

namespace Aiaetar.Services.Services.CertificatePdfService;

// The institute's QR from the Design System (docs/design/design-system/components/QRCode), drawn as inline SVG so the
// printed certificate carries the same code as the screen: navy modules on white, rounded finder eyes with gold-deep
// centres, the seal centred on whole modules, and the verification code under it. Error correction is level H, which is
// what lets the seal cover the middle of the code and still scan.
public static class CertificateQrSvg
{
    private const string Navy = "#0c2c59";
    private const string GoldDeep = "#9a6c3a";
    // Six modules of white, not the four the standard asks for: at four the margin was tight enough that a strict
    // decoder read some codes and not others, and one of six certificates failed until it was padded to 8.6. The
    // printed box grows to keep the module size the same, so nothing gets denser.
    private const int QuietZone = 6;
    private const int MatrixBorder = 4; // QRCoder's matrix already carries a 4-module white border; it is drawn here instead

    // The eyes are the standard 1:1:3:1:1 with their corners only softened, and they are drawn as one filled shape
    // (the 7x7 rounded square with the 5x5 inside it cut out) rather than as a stroked outline. Same page to the eye,
    // but OpenCV's QRCodeDetector reads this one and drops the stroked version at the same radius, which matters more
    // than the millimetre of curve: a QR that a scanner app will not read is not a QR.
    private const double EyeRadius = 1.0;

    // sizeMm sets width/height on the element itself, for the standalone file an officer drops onto artwork; the PDF
    // leaves it unset and sizes the SVG from CSS.
    public static string Build(string value, string? sealDataUri = null, bool square = true, double? sizeMm = null)
    {
        using var generator = new QRCodeGenerator();
        using var code = generator.CreateQrCode(value, QRCodeGenerator.ECCLevel.H);
        // The matrix QRCoder hands back includes its own quiet zone, so the code itself starts four modules in.
        var n = code.ModuleMatrix.Count - MatrixBorder * 2;

        // The seal covers a quarter of the code's width. Its size is kept an even/odd match with the matrix so it lands
        // on whole modules instead of half a module off centre.
        var seal = 0;
        if (!string.IsNullOrEmpty(sealDataUri))
        {
            seal = Math.Max(5, (int)Math.Round(n * 0.24, MidpointRounding.AwayFromZero));
            if (seal % 2 != n % 2) seal++;
        }
        var sealStart = (n - seal) / 2;

        static bool InEye(int r, int c, int n) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
        bool UnderSeal(int r, int c) =>
            seal > 0 && r >= sealStart - 1 && r <= sealStart + seal && c >= sealStart - 1 && c <= sealStart + seal;

        var path = new StringBuilder();
        for (var r = 0; r < n; r++)
        {
            var row = code.ModuleMatrix[r + MatrixBorder];
            for (var c = 0; c < n; c++)
                if (row[c + MatrixBorder] && !InEye(r, c, n) && !UnderSeal(r, c))
                    path.Append(FormattableString.Invariant($"M{c + QuietZone} {r + QuietZone}h1v1h-1z"));
        }

        var size = n + QuietZone * 2;
        var svg = new StringBuilder();
        var dimensions = sizeMm is { } mm ? FormattableString.Invariant($" width=\"{mm:0.##}mm\" height=\"{mm:0.##}mm\"") : string.Empty;
        svg.Append(FormattableString.Invariant(
            $"<svg class=\"qr\" viewBox=\"0 0 {size} {size}\"{dimensions} xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" aria-label=\"QR\">"));
        svg.Append(FormattableString.Invariant($"<rect width=\"{size}\" height=\"{size}\" rx=\"{(square ? 0 : 2)}\" fill=\"#ffffff\"/>"));
        svg.Append(FormattableString.Invariant($"<path d=\"{path}\" fill=\"{Navy}\" shape-rendering=\"crispEdges\"/>"));

        foreach (var (r, c) in new[] { (0, 0), (0, n - 7), (n - 7, 0) })
        {
            var x = c + QuietZone;
            var y = r + QuietZone;
            svg.Append(FormattableString.Invariant($"<path d=\"{EyePath(x, y)}\" fill=\"{Navy}\" fill-rule=\"evenodd\"/>"));
            svg.Append(FormattableString.Invariant(
                $"<rect x=\"{x + 2}\" y=\"{y + 2}\" width=\"3\" height=\"3\" rx=\"{EyeRadius * 0.4}\" fill=\"{GoldDeep}\"/>"));
        }

        if (seal > 0)
        {
            svg.Append(FormattableString.Invariant(
                $"<rect x=\"{sealStart + QuietZone - 0.6}\" y=\"{sealStart + QuietZone - 0.6}\" width=\"{seal + 1.2}\" height=\"{seal + 1.2}\" rx=\"{(seal + 1.2) / 2}\" fill=\"#ffffff\"/>"));
            svg.Append(FormattableString.Invariant(
                $"<image href=\"{sealDataUri}\" x=\"{sealStart + QuietZone}\" y=\"{sealStart + QuietZone}\" width=\"{seal}\" height=\"{seal}\" preserveAspectRatio=\"xMidYMid meet\"/>"));
        }

        svg.Append("</svg>");
        return svg.ToString();
    }

    /// One finder eye, as a filled path: a 7x7 rounded square with the 5x5 inside it cut out by the even-odd rule.
    public static string EyePath(double x, double y) =>
        $"{RoundedSquare(x, y, 7, EyeRadius)} {RoundedSquare(x + 1, y + 1, 5, EyeRadius - 0.4)}";

    private static string RoundedSquare(double x, double y, double size, double radius)
    {
        var r = Math.Min(radius, size / 2);
        var right = x + size;
        var bottom = y + size;
        return FormattableString.Invariant(
            $"M{x + r} {y}H{right - r}A{r} {r} 0 0 1 {right} {y + r}V{bottom - r}A{r} {r} 0 0 1 {right - r} {bottom}H{x + r}A{r} {r} 0 0 1 {x} {bottom - r}V{y + r}A{r} {r} 0 0 1 {x + r} {y}Z");
    }

    /// The verification code printed under the code: the last segment of the verification link.
    public static string CodeOf(string verifyUrl) =>
        Uri.TryCreate(verifyUrl, UriKind.Absolute, out var uri)
            ? uri.Segments[^1].Trim('/')
            : verifyUrl[(verifyUrl.LastIndexOf('/') + 1)..];

    /// How wide one module prints, in millimetres, for a code printed at <paramref name="printedMillimetres"/>.
    public static double ModuleMillimetres(string value, double printedMillimetres)
    {
        using var generator = new QRCodeGenerator();
        using var code = generator.CreateQrCode(value, QRCodeGenerator.ECCLevel.H);
        return printedMillimetres / (code.ModuleMatrix.Count - MatrixBorder * 2 + QuietZone * 2);
    }
}
