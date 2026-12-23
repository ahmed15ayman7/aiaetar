namespace Aiaetar.Data.Entities;

// A trainer as the public site shows them: name, title and biography in both languages, and a photo.
//
// Not a Person. A Person is a registry record and carries a national ID number, which the institute has never
// recorded for the people on its trainers page; this is site copy about a person, published by the institute, and
// nothing here is evidence of identity or of a certificate.
public class TrainerProfile : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public required string FullName { get; set; }
    public string? FullNameAr { get; set; }

    // What they are to the institute, e.g. "Quality Manager - AIAETAR".
    public string? Title { get; set; }
    public string? TitleAr { get; set; }

    public string? Bio { get; set; }
    public string? BioAr { get; set; }

    // The photo in the Trainers bucket. Public by nature, like a programme's picture.
    public Guid? PhotoFileId { get; set; }

    // The order the page lists them in; ties fall back to the name.
    public int DisplayOrder { get; set; }

    // Only a published profile reaches the public page; a draft is invisible there.
    public bool IsPublished { get; set; }

    public Guid? CreatedById { get; set; }
    public Guid? UpdatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? DeletedAt { get; set; }
}
