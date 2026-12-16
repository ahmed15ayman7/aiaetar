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
}
