namespace Aiaetar.Services.Services.VerificationService.Dtos;

// What the verification page shows. Status: Valid, Expired, Suspended, Revoked, OlderVersion or NotFound.
public class VerificationResultDto
{
    public required string Status { get; set; }

    // Null when NotFound. What it holds depends on the status (scope table): a revoked certificate has no dates
    // beyond the revocation, no preview and no download.
    public VerifiedCertificateDto? Certificate { get; set; }
}
