namespace Aiaetar.Services.Authorization;

// What a partner key may do. A key without the scope is refused before any data is read, whatever the party owns, so
// a key is never a way around the permission boundary the admin screens sit behind.
public static class ApiScopes
{
    public const string VerificationRead = "verification.read";
    public const string CertificatesRead = "certificates.read";
    public const string ProgramsRead = "programs.read";

    public static readonly IReadOnlyList<ApiScopeDefinition> All =
    [
        new(VerificationRead, "Verify a certificate by its code", "التحقق من شهادة بكودها"),
        new(CertificatesRead, "Read a certificate by its serial", "قراءة شهادة برقمها التسلسلي"),
        new(ProgramsRead, "Read the published program catalogue", "قراءة كتالوج البرامج المنشورة"),
    ];

    public static bool IsKnown(string scope) => All.Any(x => x.Code == scope);

    // Policy names, so a controller binds to a constant instead of a string it could misspell.
    public const string PolicyVerificationRead = "scope:" + VerificationRead;
    public const string PolicyCertificatesRead = "scope:" + CertificatesRead;
    public const string PolicyProgramsRead = "scope:" + ProgramsRead;

    // One policy per scope, named the same way as the permission policies.
    public static string Policy(string scope) => $"scope:{scope}";
}

public sealed record ApiScopeDefinition(string Code, string Description, string DescriptionAr);
