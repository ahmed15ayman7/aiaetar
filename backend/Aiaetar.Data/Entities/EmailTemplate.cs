using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// One email's wording in both languages, editable from the settings. Seeded from EmailTemplateCatalog in every
// environment; an edit is kept across deploys, and "reset" brings back the catalog's wording.
public class EmailTemplate
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    // e.g. "CertificateReady". Unique.
    [MaxLength(64)]
    public required string Key { get; set; }

    [MaxLength(200)]
    public required string SubjectAr { get; set; }

    [MaxLength(200)]
    public required string SubjectEn { get; set; }

    // Plain text with {variables}; a blank line starts a new paragraph.
    [MaxLength(4000)]
    public required string BodyAr { get; set; }

    [MaxLength(4000)]
    public required string BodyEn { get; set; }

    // The single button; null for emails without one.
    [MaxLength(60)]
    public string? ButtonAr { get; set; }

    [MaxLength(60)]
    public string? ButtonEn { get; set; }

    // True once someone edited it from the settings.
    public bool IsCustomized { get; set; }

    public Guid? UpdatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
