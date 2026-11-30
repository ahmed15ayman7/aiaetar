namespace Aiaetar.Services.Services.CertificateService.Dtos;

public class CertificateQueryDto
{
    // Draft, PendingApproval, Returned, Issued, Suspended, Revoked, Expired
    public string? Status { get; set; }

    // e.g. "TRN"
    public string? TemplateCode { get; set; }
    public Guid? ProgramId { get; set; }
    public Guid? CohortId { get; set; }
    public Guid? PersonId { get; set; }
    public DateOnly? IssuedFrom { get; set; }
    public DateOnly? IssuedTo { get; set; }

    // "تنتهي خلال 30 يوم"
    public int? ExpiringWithinDays { get; set; }

    // "فيها إصدار مصحح"
    public bool CorrectedOnly { get; set; }

    // Serial (prefix) or holder name (either language).
    public string? Search { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}
