namespace Aiaetar.Services.Services.DocumentService.Dtos;

public class DocumentQueryDto
{
    public string? Kind { get; set; }
    public string? Status { get; set; }
    public Guid? PersonId { get; set; }
    public Guid? FacilityId { get; set; }
    public string? Search { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public class CreateDocumentDto
{
    // ResultsTranscript, ProfessionalAssessment, ReadinessAssessment, InternalAudit, ImplementationSupport, FollowUp, Manual,
    // InstitutionalManual, ExternalCertificate.
    public required string Kind { get; set; }

    public string? Title { get; set; }
    public string? TitleAr { get; set; }

    // The transcript is generated from an enrollment: the programme, its modules and the recorded result.
    public Guid? EnrollmentId { get; set; }

    // The assessment report is a form filled in here.
    public Guid? PersonId { get; set; }
    public string? Summary { get; set; }
    public string? SummaryAr { get; set; }

    // The four reports prepared outside the system arrive as an uploaded PDF, in English, Arabic or both; a manual's PDF may follow the draft.
    public Guid? FacilityId { get; set; }
    public Guid? SourceFileId { get; set; }
    public Guid? SourceFileArId { get; set; }

    // Only for a kind that carries its QR, when the QR was printed before the draft: the code in that QR.
    public string? VerifyCode { get; set; }

    // Only for another body's certificate: all but the IAF CertSearch link are required. Its scope is the summary.
    public string? ExternalIssuer { get; set; }
    public string? ExternalNumber { get; set; }
    public DateOnly? ExternalIssuedOn { get; set; }
    public DateOnly? ExternalValidUntil { get; set; }
    public string? ExternalUrl { get; set; }
}

public class UpdateDocumentDto
{
    public string? Title { get; set; }
    public string? TitleAr { get; set; }
    public string? Summary { get; set; }
    public string? SummaryAr { get; set; }

    // Each puts its PDF in place of the draft's current one in that language.
    public Guid? SourceFileId { get; set; }
    public Guid? SourceFileArId { get; set; }

    // Another body's certificate only.
    public string? ExternalIssuer { get; set; }
    public string? ExternalNumber { get; set; }
    public DateOnly? ExternalIssuedOn { get; set; }
    public DateOnly? ExternalValidUntil { get; set; }
    public string? ExternalUrl { get; set; }
}

public class ApproveDocumentDto
{
    public required string TwoFactorCode { get; set; }
}

public class WithdrawDocumentDto
{
    public required string Reason { get; set; }
    public required string TwoFactorCode { get; set; }
}

public class DocumentProfileDto
{
    public Guid Id { get; set; }
    public string Kind { get; set; } = string.Empty;
    public string KindName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string HolderName { get; set; } = string.Empty;
    public string? Number { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? IssuedAt { get; set; }
}

public class DocumentDetailsDto
{
    public Guid Id { get; set; }
    public string Kind { get; set; } = string.Empty;
    public string KindName { get; set; } = string.Empty;
    public string KindNameAr { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? TitleAr { get; set; }
    public Guid? PersonId { get; set; }
    public Guid? FacilityId { get; set; }
    public Guid? EnrollmentId { get; set; }
    public string HolderName { get; set; } = string.Empty;
    public string? HolderNameAr { get; set; }
    public string? Summary { get; set; }
    public string? SummaryAr { get; set; }
    public Guid? SourceFileId { get; set; }
    public Guid? SourceFileArId { get; set; }
    public string? ExternalIssuer { get; set; }
    public string? ExternalNumber { get; set; }
    public DateOnly? ExternalIssuedOn { get; set; }
    public string? ExternalUrl { get; set; }
    public string? Number { get; set; }
    public string? VerifyCode { get; set; }
    public string? VerifyUrl { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public DateTime? WithdrawnAt { get; set; }
    public string? WithdrawalReason { get; set; }
}

// The public page behind a document's QR: what the document is, who holds it, its number and validity, and which
// languages of a manual can be read there.
public class PublicDocumentDto
{
    public string Status { get; set; } = string.Empty;
    public string? KindName { get; set; }
    public string? KindNameAr { get; set; }
    public string? Title { get; set; }
    public string? TitleAr { get; set; }
    public string? HolderName { get; set; }
    public string? Number { get; set; }
    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public bool HasFile { get; set; }
    public bool HasFileAr { get; set; }
    // Another body's certificate only.
    public string? Scope { get; set; }
    public string? ScopeAr { get; set; }
    public string? ExternalIssuer { get; set; }
    public string? ExternalNumber { get; set; }
    public DateOnly? ExternalIssuedOn { get; set; }
    public string? ExternalUrl { get; set; }
    public string Disclaimer { get; set; } = string.Empty;
}
