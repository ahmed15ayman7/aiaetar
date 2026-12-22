using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// One of the 57 questions: the party's evidence, and quality control's own result. The row appears when the question is
// first touched, so a missing row reads as "nothing yet".
public class MeasurementAnswer
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid MeasurementId { get; set; }

    // 1 to 57, the question's fixed number in MeasurementCatalog.
    public int Position { get; set; }

    public string? EvidenceReference { get; set; }
    public Guid? EvidenceFileId { get; set; }

    public ItemResult? Result { get; set; }

    // What is missing from a partial or unmet answer, or why the question doesn't apply.
    public string? Note { get; set; }

    // Who completes it, and by when.
    public string? Responsible { get; set; }
    public DateOnly? DueOn { get; set; }

    public ReadinessMeasurement? Measurement { get; set; }
}
