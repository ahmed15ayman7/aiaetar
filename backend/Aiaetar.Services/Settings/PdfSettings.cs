using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Services.Settings;

public class PdfSettings
{
    public const string SectionName = "Pdf";

    // The Chromium (or chrome-headless-shell) binary. The Dockerfile installs one; locally, any Chrome works.
    public string? ChromiumPath { get; set; }

    [Range(5, 300)]
    public int RenderTimeoutSeconds { get; set; } = 60;

    // The public site the QR code points to: {PublicBaseUrl}/verify/{code}.
    [Required]
    public string PublicBaseUrl { get; set; } = "https://aiaetar.com";

    // The signature line printed on certificates.
    public string SignatoryTitle { get; set; } = "المفوض بالتوقيع";
    public string SignatoryName { get; set; } = "د. فرحات · المدير التنفيذي";
}
