using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

public class TrainingProgram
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
    public int Hours { get; set; }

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
}
