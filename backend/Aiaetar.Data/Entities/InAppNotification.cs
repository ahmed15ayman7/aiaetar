using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Data.Entities;

// One staff member's copy of something that happened (scope: "جدول إشعارات + SignalR للتحديث اللحظي"). A notification
// is fanned out to one row per recipient at the moment it happens, so read state is per person and the stored record,
// not a live subscription, decides who was told.
//
// The wording is not stored: Type plus PayloadJson are rendered by the admin app's own messages, so Arabic and English
// stay in one place and rewording a line does not need a migration. This is not the email outbox (EmailMessages): that
// is a message waiting to be sent, with an encrypted body and a send lifecycle, and nothing here is ever "sent".
public class InAppNotification
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    // The recipient. Every query for these rows filters on it (CLAUDE.md Architecture rule 12).
    public Guid UserId { get; set; }

    // InAppNotificationTypes: "certificate.submitted", "payment.receipt-submitted", ...
    [MaxLength(64)]
    public required string Type { get; set; }

    // The values the line shows (holder name, serial, amount), never the sentence.
    [MaxLength(2000)]
    public string? PayloadJson { get; set; }

    // What caused it ("certificate.submitted:{versionId}:{ticks}"). A retried action looks for its key first and adds
    // nothing, so one event is one row per person. Deliberately not a unique index: a duplicate-key violation would
    // fail the save that issued the certificate, and a notification must never be able to do that (scope).
    [MaxLength(120)]
    public string? DedupeKey { get; set; }

    // The record it is about, so the bell can link to it.
    public Guid? RelatedId { get; set; }

    public DateTime? ReadAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
