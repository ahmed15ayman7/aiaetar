namespace Aiaetar.Services.Services.VerificationService.Dtos;

// Never carries an ID number, a phone or a photo. Names and title come in the request's language.
public class VerifiedCertificateDto
{
    public required string VerifyCode { get; set; }
    public required string Serial { get; set; }
    public required string HolderName { get; set; }

    // The program, or the certificate type for certificates that aren't program-based.
    public required string Title { get; set; }

    // The facility, for certificates from a facility (contract) cohort.
    public string? FacilityName { get; set; }

    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public DateTime? SuspendedAt { get; set; }
    public DateTime? RevokedAt { get; set; }

    // The version shown; above 1 for a corrected certificate.
    public int Version { get; set; }

    // The page itself, for sharing: {PublicBaseUrl}/verify/{code}.
    public required string VerifyUrl { get; set; }

    // API paths, present only when the status allows them (Valid, Expired) and the files exist.
    public string? PdfUrl { get; set; }
    public string? PreviewUrl { get; set; }

    // LinkedIn "Add to profile", for valid certificates only.
    public string? LinkedInUrl { get; set; }
}
