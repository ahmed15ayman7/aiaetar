using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// A qualification badge: an independent document for a facility, with its own number, QR and verification page,
// valid for 12 months from issue (policy guide section 5).
public class Badge : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    // A badge is always for an organisation, never a person.
    public Guid FacilityId { get; set; }

    public BadgeType Type { get; set; }

    // The scope the badge covers. The guide (condition 6) limits it to the facility named in the register.
    public string? Scope { get; set; }
    public string? ScopeAr { get; set; }

    // "BDG-QMS-2026-00012", reserved at approval.
    [MaxLength(32)]
    public string? Number { get; set; }

    // 10 Crockford Base32 characters, printed in the QR: {Urls:Site}/verify/badge/{code}.
    [MaxLength(16)]
    public string? VerifyCode { get; set; }

    public BadgeStatus Status { get; set; } = BadgeStatus.Draft;

    // A renewal is a new version with the same number and the same QR.
    public int CurrentVersion { get; set; }

    public DateTime? IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }

    public string? SuspensionReason { get; set; }
    public DateTime? SuspendedAt { get; set; }
    public DateTime? ReinstatedAt { get; set; }

    // Withdrawal is final, and starts the 14-day window for the facility to remove the badge from its channels.
    public string? WithdrawalReason { get; set; }
    public DateTime? WithdrawnAt { get; set; }
    public DateTime? RemovalDueAt { get; set; }
    public DateTime? RemovalConfirmedAt { get; set; }

    public Guid? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Submit, approve, suspend and withdraw can race; the second writer must fail, not overwrite.
    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public Facility? Facility { get; set; }
    public ICollection<BadgeCondition> Conditions { get; set; } = [];

    public DateTime? DeletedAt { get; set; }
}
