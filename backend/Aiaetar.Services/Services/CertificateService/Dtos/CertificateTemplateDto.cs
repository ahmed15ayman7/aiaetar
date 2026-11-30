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
}
