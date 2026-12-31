namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class CreateCertificateDraftDto
{
    // e.g. "TRN"
    public string TemplateCode { get; set; } = string.Empty;
    // Exactly one holder: a person, or a facility (the organisation templates).
    public Guid? PersonId { get; set; }
    public Guid? FacilityId { get; set; }

    // Required by program-based templates (TRN, ATT, DIP, TOT): its payment must be confirmed.
    public Guid? EnrollmentId { get; set; }

    // The template's own fields, by key (see GET /certificates/templates).
    public Dictionary<string, string> Fields { get; set; } = [];

    // CERT-F02: attendance and assessment confirmed by the preparer. Required before submitting.
    public bool EligibilityConfirmed { get; set; }

    // A code whose QR is already printed on the artwork; empty lets the system make one.
    public string? VerifyCode { get; set; }

    // The certificate designed outside the system, uploaded first with POST /certificates/files. Without them the
    // template is printed.
    public Guid? SourceFileId { get; set; }
    public Guid? SourceFileArId { get; set; }
}
