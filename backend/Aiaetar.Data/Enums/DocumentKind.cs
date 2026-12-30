namespace Aiaetar.Data.Enums;

// The other documents the institute issues beside certificates and badges. A certificate and a badge are two
// kinds of document; this enum covers the rest of the register.
public enum DocumentKind
{
    // Generated from the programme's modules and the recorded result of an enrollment.
    ResultsTranscript = 1,

    // A form filled in inside the system: professional assessment and qualification level.
    ProfessionalAssessment = 2,

    // Prepared outside and uploaded as a PDF; the register adds the number, the QR and the approval trail.
    ReadinessAssessment = 3,
    InternalAudit = 4,
    ImplementationSupport = 5,
    FollowUp = 6,

    // An operating manual the institute writes for a facility. Its QR is printed inside the book, so the code
    // exists from the draft on and the PDF follows once the QR is in it.
    Manual = 7,

    // The facility's institutional manual (its policies, governance and structure). Drafted and printed the same way.
    InstitutionalManual = 8,

    // A facility's certificate that another body issued (an ISO certificate, say). The institute only registers it:
    // the page behind its QR names the issuer, and links to the issuer's entry in IAF CertSearch.
    ExternalCertificate = 9,
}

public static class DocumentKindCodes
{
    public static string Code(this DocumentKind kind) => kind switch
    {
        DocumentKind.ResultsTranscript => "TRN",
        DocumentKind.ProfessionalAssessment => "PAR",
        DocumentKind.ReadinessAssessment => "RAR",
        DocumentKind.InternalAudit => "IAR",
        DocumentKind.ImplementationSupport => "ISR",
        DocumentKind.Manual => "MAN",
        DocumentKind.InstitutionalManual => "INS",
        DocumentKind.ExternalCertificate => "EXT",
        _ => "FIR",
    };

    public static string Name(this DocumentKind kind) => kind switch
    {
        DocumentKind.ResultsTranscript => "Results transcript",
        DocumentKind.ProfessionalAssessment => "Professional assessment report",
        DocumentKind.ReadinessAssessment => "Readiness assessment report",
        DocumentKind.InternalAudit => "Internal audit report",
        DocumentKind.ImplementationSupport => "System-implementation support report",
        DocumentKind.Manual => "Operating manual",
        DocumentKind.InstitutionalManual => "Institutional manual",
        DocumentKind.ExternalCertificate => "Certificate from another body",
        _ => "Follow-up and improvement report",
    };

    public static string NameAr(this DocumentKind kind) => kind switch
    {
        DocumentKind.ResultsTranscript => "بيان النتائج والساعات",
        DocumentKind.ProfessionalAssessment => "تقرير التقييم المهني وبيان المستوى",
        DocumentKind.ReadinessAssessment => "تقرير تقييم الجاهزية",
        DocumentKind.InternalAudit => "تقرير المراجعة الداخلية",
        DocumentKind.ImplementationSupport => "تقرير دعم تطبيق النظام",
        DocumentKind.Manual => "دليل تشغيل",
        DocumentKind.InstitutionalManual => "الدليل المؤسسي",
        DocumentKind.ExternalCertificate => "شهادة من جهة خارجية",
        _ => "تقرير المتابعة والتحسين",
    };

    // The books written for a facility, and another body's certificate: the QR is printed inside, so the code comes
    // with the draft and the PDF after it, and whoever scans the QR may read that PDF.
    public static bool CarriesQr(this DocumentKind kind) => kind is
        DocumentKind.Manual or DocumentKind.InstitutionalManual or DocumentKind.ExternalCertificate;

    // The four reports, the books and another body's certificate: prepared outside the system and uploaded as a PDF.
    public static bool IsUploaded(this DocumentKind kind) => kind is
        DocumentKind.ReadinessAssessment or DocumentKind.InternalAudit
        or DocumentKind.ImplementationSupport or DocumentKind.FollowUp
        || kind.CarriesQr();
}
