namespace Aiaetar.Data.Entities;

// A person on the about page's leadership block: the institute's management and its expert faculty, as the institute
// describes them in public. Name, title and biography in both languages, and a photo when there is one.
//
// Not a Person, for the same reason a trainer profile is not: a Person is a registry record with a national ID number,
// and this is published copy about someone the institute works with. It is also not a TrainerProfile: those are the
// people on the trainers page, and this block is the institute's own leadership and its faculty as one list.
public class TeamMemberProfile : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public required string FullName { get; set; }
    public string? FullNameAr { get; set; }

    // What they are to the institute, e.g. "Quality Manager - AIAETAR".
    public string? Title { get; set; }
    public string? TitleAr { get; set; }

    public string? Bio { get; set; }
    public string? BioAr { get; set; }

    // The photo in the Team bucket. Null is normal: not everyone on this block has a photograph, and the page draws a
    // monogram instead of leaving a hole.
    public Guid? PhotoFileId { get; set; }

    // The order the page lists them in.
    public int DisplayOrder { get; set; }

    // Only a published entry reaches the public page.
    public bool IsPublished { get; set; }

    public Guid? CreatedById { get; set; }
    public Guid? UpdatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? DeletedAt { get; set; }
}
