using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// A person registered in a cohort, with the payment trail certificates depend on: no confirmed payment, no draft.
public class Enrollment
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid CohortId { get; set; }
    public Guid PersonId { get; set; }

    // The trainee's department in the facility that booked the cohort, set by that facility in its portal.
    public Guid? DepartmentId { get; set; }

    public EnrollmentStatus Status { get; set; } = EnrollmentStatus.Registered;
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Unpaid;

    // The price when they registered, so a later price change doesn't rewrite what they owe. 0 in contract cohorts.
    [Column(TypeName = "decimal(10,2)")]
    public decimal Fee { get; set; }

    [Column(TypeName = "decimal(10,2)")]
    public decimal DiscountAmount { get; set; }
    public string? DiscountReason { get; set; }

    // What actually arrived. Revenue counts this, not the list price (scope).
    [Column(TypeName = "decimal(10,2)")]
    public decimal? PaidAmount { get; set; }

    // InstaPay transaction reference typed with the receipt.
    [MaxLength(64)]
    public string? PaymentRef { get; set; }

    // The receipt image or PDF.
    public Guid? ReceiptFileId { get; set; }

    // The private upload link sent to the trainee: SHA-256 of a 32-byte random token. Valid until it expires
    // (14 days) or the payment is confirmed (scope).
    [MaxLength(64)]
    public string? ReceiptLinkTokenHash { get; set; }
    public DateTime? ReceiptLinkExpiresAt { get; set; }
    public DateTime? ReceiptSubmittedAt { get; set; }
    public Guid? ReceiptSubmittedById { get; set; }

    public Guid? PaymentDecidedById { get; set; }
    public DateTime? PaymentDecidedAt { get; set; }
    public string? PaymentRejectionReason { get; set; }

    public DateTime? CompletedAt { get; set; }

    // The LMS's id for this enrollment, once that integration exists.
    [MaxLength(64)]
    public string? ExternalRef { get; set; }

    public Guid? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // A confirmation and a rejection (or a new receipt) racing on the same enrollment: the second one loses.
    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public Cohort? Cohort { get; set; }
    public FacilityDepartment? Department { get; set; }
    public Person? Person { get; set; }

    [NotMapped]
    public decimal AmountDue => Math.Max(0, Fee - DiscountAmount);
}
