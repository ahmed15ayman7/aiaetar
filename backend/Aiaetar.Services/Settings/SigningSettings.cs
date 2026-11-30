namespace Aiaetar.Services.Settings;

public class SigningSettings
{
    public const string SectionName = "Signing";

    // The institute's signing certificate as a base64 PKCS#12 (.pfx), and its password. Secrets: Signing__PfxBase64,
    // Signing__PfxPassword. Required outside Development and Testing. Scope: self-signed first; upgrading to a
    // CA-issued certificate is swapping this value — no code change.
    public string? PfxBase64 { get; set; }
    public string? PfxPassword { get; set; }

    public string Reason { get; set; } = "Issued by AIAETAR";
    public string Location { get; set; } = "Hurghada, Egypt";
}
