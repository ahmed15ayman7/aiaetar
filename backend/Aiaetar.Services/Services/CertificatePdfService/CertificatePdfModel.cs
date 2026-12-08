namespace Aiaetar.Services.Services.CertificatePdfService;

// Everything printed on a certificate, already resolved: the builder only lays it out.
public sealed record CertificatePdfModel(
    string TemplateCode,
    string TemplateNameAr,
    string TemplateName,
    string? Intro,
    string? Lead,
    string? Subject,
    string? Tail,
    IReadOnlyDictionary<string, string> Values,
    string HolderNameAr,
    string HolderName,
    string Serial,
    DateTime IssuedAt,
    DateTime? ExpiresAt,
    int Version,
    string VerifyUrl,
    string InstituteNameAr,
    string SignatoryTitle,
    string SignatoryName);
