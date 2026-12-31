using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// A certificate across its whole life. Its content lives in versions: v1 is the original; a correction is v2 with
// the same serial and verification code, and v1 becomes Superseded.
public class Certificate : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid TemplateId { get; set; }

    // The holder: exactly one of these is set. A person holds the individual templates; a facility holds the
    // organisation ones (R1b).
    public Guid? PersonId { get; set; }
    public Guid? FacilityId { get; set; }
    public Guid? EnrollmentId { get; set; }

    // Reserved at first approval: "TRN-001-2026-00045". Unique.
    [MaxLength(32)]
    public string? Serial { get; set; }

    // 10 Base32 characters, set with the draft so the QR can go into artwork made outside the system: random, or the
    // code already printed. The QR points to /verify/{VerifyCode}, which answers only after approval. Unique.
    [MaxLength(16)]
    public string? VerifyCode { get; set; }

    public CertificateStatus Status { get; set; } = CertificateStatus.Draft;

    // The approved version shown to the world; 0 until the first approval.
    public int CurrentVersion { get; set; }

    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }

    public SuspensionReason? SuspensionReason { get; set; }
    public DateTime? SuspendedAt { get; set; }
    public RevocationReason? RevocationReason { get; set; }
    public DateTime? RevokedAt { get; set; }

    public Guid? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Approve, return, suspend and revoke can race; the second writer must fail, not overwrite.
    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public CertificateTemplate? Template { get; set; }
    public Person? Person { get; set; }
    public Facility? Facility { get; set; }
    public Enrollment? Enrollment { get; set; }
    public ICollection<CertificateVersion> Versions { get; set; } = [];
    public ICollection<CertificateEvent> Events { get; set; } = [];

    public DateTime? DeletedAt { get; set; }
}
