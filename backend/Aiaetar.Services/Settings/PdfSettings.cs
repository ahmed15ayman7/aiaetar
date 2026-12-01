using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Services.Settings;

public class PdfSettings
{
    public const string SectionName = "Pdf";

    // The Chromium (or chrome-headless-shell) binary. The Dockerfile installs one; locally, any Chrome works.
    public string? ChromiumPath { get; set; }

    [Range(5, 300)]
    public int RenderTimeoutSeconds { get; set; } = 60;

    // The signature line printed on certificates.
    public string SignatoryTitle { get; set; } = "المفوض بالتوقيع";
    public string SignatoryName { get; set; } = "د. فرحات · المدير التنفيذي";
}
