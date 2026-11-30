using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// One check on the public verification page (CERT-F09): what was tried, what it showed, and roughly from where.
// Never holds an ID number or a full IP address.
public class VerificationAttempt
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public VerificationMethod Method { get; set; }
    public VerificationResult Result { get; set; }

    // The certificate found, if any.
    public Guid? CertificateId { get; set; }

    // The serial or verification code typed, kept to spot guessing. Null for ID-number and PDF checks.
    [MaxLength(64)]
    public string? Query { get; set; }

    // A real serial with a first name that doesn't match it: shown publicly as "not found".
    public bool NameMismatch { get; set; }

    // The client IP with its host part zeroed (IPv4 /24, IPv6 /48).
    [MaxLength(64)]
    public string? IpMasked { get; set; }

    // From a local GeoLite2 database, once it's set up (reports, R2).
    [MaxLength(2)]
    public string? Country { get; set; }

    [MaxLength(100)]
    public string? City { get; set; }

    [MaxLength(200)]
    public string? UserAgent { get; set; }

    public DateTime At { get; set; } = DateTime.UtcNow;
}
