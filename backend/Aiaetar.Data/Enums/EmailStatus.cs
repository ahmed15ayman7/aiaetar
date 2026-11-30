namespace Aiaetar.Data.Enums;

public enum EmailStatus
{
    // Waiting in the outbox, or waiting for its next retry.
    Pending,

    // Accepted by the mail server.
    Sent,

    // Gave up after the last retry.
    Failed,

    // Not sent on purpose: the recipient opted out, or has no email. Kept so the log shows why.
    Skipped,
}
