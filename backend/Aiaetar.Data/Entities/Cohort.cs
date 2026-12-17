using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// One run of a program. Open cohorts take individual registrations and payments; a contract cohort is booked by
// a facility, which pays once for everyone (scope decision).
public class Cohort : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid ProgramId { get; set; }

    // "{program code}-{year}-{nn}", e.g. "PRG-DIP-001-2026-03". Unique.
    [MaxLength(48)]
    public required string Code { get; set; }

    public CohortType Type { get; set; }
    public CohortStatus Status { get; set; } = CohortStatus.Planned;
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string? Location { get; set; }
    public string? LocationAr { get; set; }
    public int? Capacity { get; set; }

    // Overrides the program's list price for this run; null uses the program's.
    [Column(TypeName = "decimal(10,2)")]
    public decimal? Fee { get; set; }

    // Contract cohorts. The facility becomes a record of its own with the Facilities module (R2).
    public string? FacilityName { get; set; }
    public string? FacilityNameAr { get; set; }
    public Guid? ContractId { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal? ContractAmount { get; set; }

    // Contract payment, confirmed once for the whole cohort.
    public bool ContractPaid { get; set; }
    public string? ContractPaymentRef { get; set; }
    public Guid? ContractPaymentConfirmedById { get; set; }
    public DateTime? ContractPaymentConfirmedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Two people confirming or editing the contract payment at once must not overwrite each other.
    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public TrainingProgram? Program { get; set; }
    public ICollection<CohortTrainer> Trainers { get; set; } = [];
    public ICollection<Enrollment> Enrollments { get; set; } = [];

    public DateTime? DeletedAt { get; set; }
}
