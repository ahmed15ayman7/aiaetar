namespace Aiaetar.Services.Services.CertificateService.Dtos;

// Re-takes the snapshot from the person and enrollment as they are now, with these fields.
public class UpdateCertificateDraftDto
{
    public Dictionary<string, string> Fields { get; set; } = [];
    public bool EligibilityConfirmed { get; set; }
}
