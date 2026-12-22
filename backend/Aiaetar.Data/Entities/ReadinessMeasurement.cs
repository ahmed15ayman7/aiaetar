using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// The measurement questionnaire (form MQ) that follows an assessment: 57 questions, each answered with evidence by the
// party responsible for it and judged by quality control. It lives with its assessment, one for each, and keeps moving
// after the report is approved. The questions and the decision rule are in MeasurementCatalog and MeasurementScoring.
public class ReadinessMeasurement
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid AssessmentId { get; set; }

    // "MQ-2026-003", taken when the measurement is opened. Unique.
    [MaxLength(32)]
    public required string Number { get; set; }

    // Printed as Rev.00; goes up each time a closed measurement is opened again.
    public int Revision { get; set; }

    // Quality control's signature. Set while the measurement is closed.
    public Guid? ClosedById { get; set; }
    public DateTime? ClosedAt { get; set; }

    // The report each party signed on paper, uploaded once the measurement is closed.
    public Guid? OwnerCopyFileId { get; set; }
    public Guid? OperatorCopyFileId { get; set; }
    public Guid? FacilitiesCopyFileId { get; set; }

    public Guid? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // An answer saved while someone else closes the measurement loses.
    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public FacilityAssessment? Assessment { get; set; }
    public ICollection<MeasurementAnswer> Answers { get; set; } = [];
}
