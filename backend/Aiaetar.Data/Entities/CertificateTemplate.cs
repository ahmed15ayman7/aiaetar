using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// One of the institute's certificate templates (2026 catalogue): TRN-001 … QSA-020. Seeded from code in every
// environment; a new template is a row, not a migration.
public class CertificateTemplate
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    // "TRN" — the first part of the serial.
    [MaxLength(8)]
    public required string TypeCode { get; set; }

    // "001"
    [MaxLength(3)]
    public required string Number { get; set; }

    public required string Name { get; set; }
    public string? NameAr { get; set; }

    public TemplateHolderKind HolderKind { get; set; }

    // Program-based templates (TRN, ATT, DIP, TOT) take the program, hours and dates from a paid enrollment.
    public bool RequiresEnrollment { get; set; }

    // Default validity; null = none. A program's own validity wins for program-based certificates.
    public int? ValidityMonths { get; set; }

    // "R1a" or "R1b": which release turns the template on.
    [MaxLength(8)]
    public required string Phase { get; set; }
    public bool IsActive { get; set; }

    // The template's own fields (e.g. "scope", "level"), beyond the snapshot every certificate carries.
    public List<string> Fields { get; set; } = [];

    // Certificate wording, as in the template file. Placeholders: {prog}, {hours}, {from}, {to}, and Fields.
    public string? Intro { get; set; }
    public string? Lead { get; set; }
    public string? Subject { get; set; }
    public string? Tail { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public string Code => $"{TypeCode}-{Number}";
}
