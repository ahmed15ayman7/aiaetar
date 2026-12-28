namespace Aiaetar.Data.Entities;

// One line of a facility's own activity log: who did what in the portal. Only ever added to.
public class FacilityActivity
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid FacilityId { get; set; }

    // The name and role at the time, so a later rename doesn't rewrite the log.
    public required string ActorName { get; set; }
    public string? ActorNameAr { get; set; }
    public Enums.FacilityRole ActorRole { get; set; }

    // "finding.resolved"; the portal writes the sentence in its own language around the subject.
    public required string Type { get; set; }
    public string? Subject { get; set; }

    public DateTime At { get; set; }

    public Facility? Facility { get; set; }
}
