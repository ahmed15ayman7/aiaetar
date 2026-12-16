namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class CertificateTemplateDto
{
    // e.g. "TRN-001"
    public required string Code { get; set; }
    public required string TypeCode { get; set; }
    public required string Name { get; set; }

    // Person, Facility, Both
    public required string HolderKind { get; set; }
    public bool RequiresEnrollment { get; set; }
    public int? ValidityMonths { get; set; }
    public required string Phase { get; set; }
    public bool IsActive { get; set; }
    public required IReadOnlyList<TemplateFieldDto> Fields { get; set; }

    // What the certificate itself prints, for the issue form's preview. The document is Arabic in every UI language,
    // so these are not resolved by Accept-Language; {placeholders} are filled the same way the PDF fills them.
    public required CertificateWordingDto Wording { get; set; }
}

public class CertificateWordingDto
{
    public required string Title { get; set; }
    public required string TitleEn { get; set; }
    public string? Intro { get; set; }
    public string? Lead { get; set; }
    public string? Subject { get; set; }
    public string? Tail { get; set; }
}
