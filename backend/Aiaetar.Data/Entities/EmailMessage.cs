using System.ComponentModel.DataAnnotations;

using Aiaetar.Data.Enums;
using Aiaetar.Data.Security;

namespace Aiaetar.Data.Entities;

// The outbox. A message is written in the same save as the change that caused it, and EmailDispatchJob sends it
// later, so a mail server being down never fails (or rolls back) a certificate, a payment or a registration.
public class EmailMessage
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    [MaxLength(64)]
    public required string TemplateKey { get; set; }

    // Addresses and bodies are encrypted at rest: bodies carry private links (receipt upload, password reset).
    [Encrypted]
    public required string ToAddress { get; set; }

    [MaxLength(200)]
    public string? ToName { get; set; }

    [MaxLength(300)]
    public required string Subject { get; set; }

    // Cleared once sent: the links in them shouldn't outlive their purpose in the database.
    [Encrypted]
    public string? HtmlBody { get; set; }

    [Encrypted]
    public string? TextBody { get; set; }

    // The certificate PDF, for "certificate ready".
    public Guid? AttachmentFileId { get; set; }

    [MaxLength(200)]
    public string? AttachmentName { get; set; }

    // For the List-Unsubscribe header (trainee messages other than the certificate itself).
    [MaxLength(500)]
    public string? UnsubscribeUrl { get; set; }

    public EmailPriority Priority { get; set; } = EmailPriority.Normal;
    public EmailStatus Status { get; set; } = EmailStatus.Pending;
    public int Attempts { get; set; }
    public DateTime NextAttemptAt { get; set; } = DateTime.UtcNow;

    [MaxLength(500)]
    public string? LastError { get; set; }

    public DateTime? SentAt { get; set; }

    // Who it's for and what it's about: the log's filters, and "send once" checks (a reminder per certificate).
    public Guid? PersonId { get; set; }
    public Guid? UserId { get; set; }
    public Guid? RelatedId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
