using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// Any document the institute issues that is not a certificate and not a badge. Same idea throughout: a number,
// a QR that resolves to a public page, an approval, and the same states as a certificate.
public class Document : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public DocumentKind Kind { get; set; }

    // The holder as it was when the document was issued, so a later rename never rewrites an issued document.
    public Guid? HolderPersonId { get; set; }
    public Guid? HolderFacilityId { get; set; }
    [MaxLength(200)]
    public required string HolderName { get; set; }
    [MaxLength(200)]
    public string? HolderNameAr { get; set; }

    // The enrollment a results transcript was generated from.
    public Guid? EnrollmentId { get; set; }

    [MaxLength(200)]
    public required string Title { get; set; }
    [MaxLength(200)]
    public string? TitleAr { get; set; }

    // What the document says: the transcript's programme, hours, modules and result, or the assessment's answers.
    [MaxLength(4000)]
    public string? Summary { get; set; }
    [MaxLength(4000)]
    public string? SummaryAr { get; set; }

    // The uploaded PDF of a document prepared outside the system, and its Arabic edition. Either one is enough.
    public Guid? SourceFileId { get; set; }
    public Guid? SourceFileArId { get; set; }

    // Another body's certificate only: who issued it, under what number and when, and its page in IAF CertSearch.
    // Its scope is the summary, and the day it runs out is ExpiresAt.
    [MaxLength(200)]
    public string? ExternalIssuer { get; set; }
    [MaxLength(64)]
    public string? ExternalNumber { get; set; }
    public DateOnly? ExternalIssuedOn { get; set; }
    [MaxLength(512)]
    public string? ExternalUrl { get; set; }

    [MaxLength(32)]
    public string? Number { get; set; }
    [MaxLength(16)]
    public string? VerifyCode { get; set; }

    public DocumentStatus Status { get; set; } = DocumentStatus.Draft;

    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }

    [MaxLength(500)]
    public string? WithdrawalReason { get; set; }
    public DateTime? WithdrawnAt { get; set; }

    public Guid? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Approve and withdraw can race; the second writer must fail, not overwrite.
    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public DateTime? DeletedAt { get; set; }
}

// The last document number used per kind per year, incremented atomically so two approvals never share one.
public class DocumentSerialCounter
{
    [MaxLength(8)]
    public required string Kind { get; set; }
    public int Year { get; set; }
    public int LastValue { get; set; }
}
