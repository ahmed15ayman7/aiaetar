namespace Aiaetar.Services.Services.VerificationService;

// What the public page needs about one certificate, in both languages, cached by verification code. The status
// shown is worked out on every read, so an expiry date passing doesn't wait for the cache.
public sealed record VerificationSnapshot(
    Guid CertificateId,
    string VerifyCode,
    string Serial,
    string Status,
    string HolderName,
    string? HolderNameAr,
    string Title,
    string? TitleAr,
    string? FacilityName,
    string? FacilityNameAr,
    DateTime? IssuedAt,
    DateTime? ExpiresAt,
    DateTime? SuspendedAt,
    DateTime? RevokedAt,
    int Version,
    Guid? PdfFileId,
    Guid? PreviewFileId,
    Guid? PdfEnFileId = null);
