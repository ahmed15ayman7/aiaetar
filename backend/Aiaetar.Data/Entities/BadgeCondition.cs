namespace Aiaetar.Data.Entities;

// One of the policy guide's eight conditions for using a badge. Each carries its own evidence file; the draft cannot
// be submitted until all eight are complete (guide section 4).
public class BadgeCondition
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid BadgeId { get; set; }

    // 1 to 8, the guide's order.
    public int Position { get; set; }

    public required string Title { get; set; }
    public string? TitleAr { get; set; }

    public Guid? AttachmentFileId { get; set; }
    // What the facility sent from its portal, waiting for the institute to accept it as the evidence.
    public Guid? SubmittedFileId { get; set; }
    public DateTime? SubmittedAt { get; set; }

    public DateTime? CompletedAt { get; set; }
    public Guid? CompletedById { get; set; }

    public Badge? Badge { get; set; }
}
