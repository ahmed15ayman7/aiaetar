using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;
using Aiaetar.Data.Security;

namespace Aiaetar.Data.Entities;

// One record per human being, whatever their role: trainee, trainer and staff are roles on top of it.
public class Person : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    // As on the ID document; for a passport, exactly as printed.
    public required string FullName { get; set; }
    public string? FullNameAr { get; set; }

    public IdDocumentType IdDocumentType { get; set; }

    // Plaintext in memory, AES-256-GCM in the database.
    [Encrypted]
    public required string IdNumber { get; set; }

    // HMAC of type + nationality (passports) + normalized number: exact search and the duplicate check.
    public required string IdNumberHash { get; set; }

    // ISO 3166-1 alpha-2, e.g. "EG".
    [MaxLength(2)]
    public required string Nationality { get; set; }

    public Gender? Gender { get; set; }
    public DateOnly? BirthDate { get; set; }

    // E.164, e.g. "+201001234567".
    [Encrypted]
    public string? Phone { get; set; }
    public string? PhoneHash { get; set; }

    [MaxLength(256)]
    public string? Email { get; set; }

    // The person used the unsubscribe link: no more reminders or payment emails. Their certificate email still goes
    // out (scope), and so do emails they ask for themselves (a lost-certificate link).
    public bool EmailOptOut { get; set; }
    public DateTime? EmailOptOutAt { get; set; }

    // The trainer's photo (scope: R2). File storage exists; the upload endpoint doesn't yet.
    public Guid? PhotoFileId { get; set; }

    // Both names and the email, normalized for search (hamza, ة/ه, ى/ي, diacritics, case). Written on every save.
    public string SearchText { get; set; } = string.Empty;

    public Guid? CreatedById { get; set; }
    public Guid? UpdatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Referenced by certificates and enrollments, so never hard-deleted (scope: data kept forever).
    public DateTime? DeletedAt { get; set; }

    public ICollection<PersonRole> Roles { get; set; } = [];
}
