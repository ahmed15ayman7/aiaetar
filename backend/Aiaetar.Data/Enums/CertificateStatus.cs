namespace Aiaetar.Data.Enums;

// The certificate as a whole. "Expired" isn't stored: it's an Issued certificate whose ExpiresAt has passed.
public enum CertificateStatus
{
    // No version approved yet: being prepared, waiting for approval, or returned.
    Draft,

    Issued,

    // Temporary, with a documented reason (CERT-F08); can return to Issued.
    Suspended,

    // Final.
    Revoked,
}
