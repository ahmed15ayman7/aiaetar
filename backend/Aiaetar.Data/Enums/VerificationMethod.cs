namespace Aiaetar.Data.Enums;

// How someone checked a certificate on the public verification page.
public enum VerificationMethod
{
    // The QR code (or the /verify/{code} link).
    Code,

    // Serial number + first name.
    Serial,

    // National ID (or passport) number + first name.
    IdNumber,

    // An uploaded PDF, matched by its SHA-256.
    Pdf,
}
