using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;

namespace Aiaetar.Data.Entities;

// One question the assistant knows how to answer, in both languages, with where the answer comes from.
// Always live data: the bank is edited once and answers the public site, whichever environment staff are in.
public class KnowledgeEntry : ISoftDeletable
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    // The catalogue entry this row was seeded from; null for one staff added. Lets the seeder add only what is missing.
    [MaxLength(32)]
    public string? CatalogKey { get; set; }

    public AssistantAudience Audience { get; set; }
    public AssistantAnswerSource Source { get; set; }

    // For a live answer: the read the assistant makes (AssistantTools.All).
    [MaxLength(32)]
    public string? Tool { get; set; }

    [MaxLength(300)]
    public required string QuestionAr { get; set; }

    [MaxLength(300)]
    public string? QuestionEn { get; set; }

    // Other ways people ask the same thing, one per line, so the assistant matches any wording.
    [MaxLength(2000)]
    public string? Variants { get; set; }

    [MaxLength(2000)]
    public string? AnswerAr { get; set; }

    [MaxLength(2000)]
    public string? AnswerEn { get; set; }

    // For a staff answer: shown only to holders of this permission. Null means every signed-in user.
    [MaxLength(64)]
    public string? Permission { get; set; }

    public KnowledgeStatus Status { get; set; }
    public Guid? ReviewedById { get; set; }
    public DateTime? ReviewedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ConcurrencyCheck]
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    public DateTime? DeletedAt { get; set; }
}
