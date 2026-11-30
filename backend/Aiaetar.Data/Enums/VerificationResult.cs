namespace Aiaetar.Data.Enums;

// What the verification page showed.
public enum VerificationResult
{
    Valid,
    Expired,
    Suspended,
    Revoked,

    // An uploaded PDF of a version that a correction replaced.
    OlderVersion,

    // Nothing matched (including a right serial with the wrong name, which the page doesn't tell apart).
    NotFound,
}
