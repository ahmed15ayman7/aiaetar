using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// The answer to one of the 78 items. The row appears when the item is first answered, so a missing row reads as
// "not reviewed yet" and the audit trail shows every change of an answer.
public class AssessmentItem
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid AssessmentId { get; set; }

    // 1 to 78, the item's fixed number in AssessmentCatalog.
    public int Position { get; set; }

    public ItemResult? Result { get; set; }
    public string? Note { get; set; }
    public Guid? EvidenceFileId { get; set; }

    public FacilityAssessment? Assessment { get; set; }
}
