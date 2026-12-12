using System.Globalization;
using System.Text.RegularExpressions;

using Aiaetar.Services.Services.CertificatePdfService;

using QRCoder;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

// The printed certificate's QR is drawn by hand from the code's matrix, so the drawing itself is asserted here: the
// modules must be the code's own modules, the three finder eyes must sit on the corners, and the white border must be the
// design's four modules. A wrong offset produces an image that still looks like a QR code and does not scan at all, which
// is exactly what happened once while this was being written.
public partial class CertificateQrSvgTests
{
    private const string Url = "https://www.aiaetar.com/verify/AIAETAR-QLE-2026-0001";
    private const int QuietZone = 6;

    [GeneratedRegex(@"M(\d+) (\d+)h1v1h-1z")]
    private static partial Regex ModuleCommand();

    [GeneratedRegex(@"<image href=""[^""]*"" x=""([\d.]+)"" y=""([\d.]+)"" width=""([\d.]+)"" height=""([\d.]+)""")]
    private static partial Regex SealImage();

    private static int MatrixSize()
    {
        using var generator = new QRCodeGenerator();
        using var code = generator.CreateQrCode(Url, QRCodeGenerator.ECCLevel.H);
        // QRCoder's matrix carries its own four-module border; the drawing adds the quiet zone itself.
        return code.ModuleMatrix.Count - 8;
    }

    private static HashSet<(int Row, int Column)> DrawnModules(string svg)
    {
        var drawn = new HashSet<(int, int)>();
        foreach (Match m in ModuleCommand().Matches(svg))
        {
            var column = int.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture) - QuietZone;
            var row = int.Parse(m.Groups[2].Value, CultureInfo.InvariantCulture) - QuietZone;
            drawn.Add((row, column));
        }
        return drawn;
    }

    private static bool InEye(int row, int column, int n) =>
        (row < 7 && column < 7) || (row < 7 && column >= n - 7) || (row >= n - 7 && column < 7);

    [Fact]
    public void Every_module_outside_the_eyes_is_drawn_exactly_where_the_code_has_it()
    {
        var svg = CertificateQrSvg.Build(Url, sealDataUri: null);
        var drawn = DrawnModules(svg);
        var n = MatrixSize();

        using var generator = new QRCodeGenerator();
        using var code = generator.CreateQrCode(Url, QRCodeGenerator.ECCLevel.H);

        for (var row = 0; row < n; row++)
            for (var column = 0; column < n; column++)
            {
                if (InEye(row, column, n)) continue;
                var expected = code.ModuleMatrix[row + 4][column + 4];
                drawn.Contains((row, column)).Should().Be(expected, $"module ({row},{column})");
            }
    }

    [Fact]
    public void Nothing_is_drawn_inside_the_quiet_zone()
    {
        var svg = CertificateQrSvg.Build(Url, sealDataUri: null);
        var n = MatrixSize();
        foreach (Match m in ModuleCommand().Matches(svg))
        {
            var column = int.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture) - QuietZone;
            var row = int.Parse(m.Groups[2].Value, CultureInfo.InvariantCulture) - QuietZone;
            row.Should().BeInRange(0, n - 1);
            column.Should().BeInRange(0, n - 1);
        }
    }

    [Fact]
    public void The_three_finder_eyes_sit_on_the_corners_with_the_corners_only_softened()
    {
        var svg = CertificateQrSvg.Build(Url, sealDataUri: null);
        var n = MatrixSize();
        // The eyes sit on the code's corners, which start after the quiet zone.
        var corners = new[] { ((double)QuietZone, (double)QuietZone), ((double)(n - 7 + QuietZone), (double)QuietZone), ((double)QuietZone, (double)(n - 7 + QuietZone)) };
        foreach (var (x, y) in corners)
        {
            // One filled path per eye: the 7x7 rounded square with the 5x5 inside cut out, and the design's gold
            // centre on top. The path comes from the builder itself so this pins where the eyes are, not how they bend.
            svg.Should().Contain($"<path d=\"{CertificateQrSvg.EyePath(x, y)}\" fill=\"#0c2c59\" fill-rule=\"evenodd\"/>");
            svg.Should().Contain($"<rect x=\"{x + 2}\" y=\"{y + 2}\" width=\"3\" height=\"3\" rx=\"0.4\" fill=\"#9a6c3a\"");
            svg.Should().NotContain($"stroke=\"#0c2c59\"", "a stroked eye is the shape OpenCV will not read");
        }
    }

    [Fact]
    public void The_seal_is_centred_on_whole_modules_and_keeps_the_codes_parity()
    {
        var svg = CertificateQrSvg.Build(Url, sealDataUri: "data:image/png;base64,AAAA");
        var n = MatrixSize();
        var seal = SealImage().Match(svg);
        seal.Success.Should().BeTrue();
        var width = int.Parse(seal.Groups[3].Value, CultureInfo.InvariantCulture);
        width.Should().BeGreaterThanOrEqualTo(5);
        (width % 2).Should().Be(n % 2, "an even seal on an odd matrix lands half a module off centre");
        seal.Groups[1].Value.Should().Be((QuietZone + (n - width) / 2).ToString(CultureInfo.InvariantCulture));
        seal.Groups[2].Value.Should().Be(seal.Groups[1].Value);
    }

    [Fact]
    public void The_caption_under_the_code_is_the_verification_code()
    {
        CertificateQrSvg.CodeOf(Url).Should().Be("AIAETAR-QLE-2026-0001");
        CertificateQrSvg.CodeOf("https://aiaetar.com/ar/verify/K7Q2-9XMA/").Should().Be("K7Q2-9XMA");
    }

    [Fact]
    public void The_module_prints_wide_enough_to_scan()
    {
        // 0.4mm per module is the usual floor for a code printed on paper.
        CertificateQrSvg.ModuleMillimetres(Url, 25).Should().BeGreaterThanOrEqualTo(0.4);
    }
}
