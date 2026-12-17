using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

public class TrainingProgram : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    // The institute's own code, e.g. "PRG-DIP-001". Unique.
    [MaxLength(32)]
    public required string Code { get; set; }

    public required string Title { get; set; }
    public string? TitleAr { get; set; }
    public string? Description { get; set; }
    public string? DescriptionAr { get; set; }

    public ProgramCategory Category { get; set; }
    public ProgramStatus Status { get; set; } = ProgramStatus.Draft;

    // Training hours, as the client's own catalogue gives them. Null means nobody has given a figure yet: the site
    // then shows no duration at all, because weeks cannot be turned into hours without hours per week, and inventing
    // one is worse than saying nothing.
    public int? Hours { get; set; }

    // What the website's card shows, in the client's approved design: a cover image, how it is delivered, how deep it
    // goes, and which of the site's five buckets it sits in. The bucket falls back to the catalogue category when it
    // is not set (ProgramSiteCategories.For), so the site never has a program it cannot place.
    [MaxLength(400)]
    public string? ImagePath { get; set; }
    public ProgramDelivery? Delivery { get; set; }
    public ProgramLevel? Level { get; set; }
    public ProgramSiteCategory? SiteCategory { get; set; }

    // Certificate validity; null means it never expires.
    public int? ValidityMonths { get; set; }

    // List price in EGP for open cohorts. A cohort may override it.
    [Column(TypeName = "decimal(10,2)")]
    public decimal Fee { get; set; }

    // The program's cover image (scope: R2 program content). File storage exists; the upload endpoint doesn't yet.
    public Guid? CoverFileId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<ProgramModule> Modules { get; set; } = [];
    public ICollection<Cohort> Cohorts { get; set; } = [];

    public DateTime? DeletedAt { get; set; }
}
