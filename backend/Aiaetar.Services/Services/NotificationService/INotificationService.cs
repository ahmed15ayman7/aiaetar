using Aiaetar.Data.Entities;

namespace Aiaetar.Services.Services.NotificationService;

// Writes emails to the outbox. Nothing here saves: each message joins the caller's SaveChanges, so it exists only
// if the change that caused it was saved (and is sent later by EmailDispatchJob, never inside the request).
public interface INotificationService
{
    // Trainees. Each is skipped (recorded as Skipped) for someone who unsubscribed, except the certificate itself.
    // The cohort (with its program) and person are passed in: a new enrollment's navigations aren't loaded yet.
    Task QueueRegistrationAsync(Enrollment enrollment, Cohort cohort, Person person, string? uploadUrl, DateTime? linkExpiresAt);
    Task QueuePaymentConfirmedAsync(Enrollment enrollment);
    Task QueuePaymentRejectedAsync(Enrollment enrollment, string uploadUrl, DateTime linkExpiresAt);
    Task QueueCohortReminderAsync(Enrollment enrollment);
    Task QueueCertificateReadyAsync(Certificate certificate, CertificateVersion version, StoredFile pdf);
    Task QueueExpiryReminderAsync(Certificate certificate);
    Task QueueLostCertificatesAsync(Person person);

    // Staff.
    Task QueueDailyDigestAsync(User recipient, int pendingCertificates, int pendingReceipts, DateTime? oldestSince);
    // From the recipient's own account (actor null or the recipient): an alert with a "not me" button that ends every
    // session. Done by someone else: a notice naming who did it.
    Task QueueSecurityAlertAsync(User recipient, SecurityEvent securityEvent, string? subjectName, User? actor, string? device);
    // A sensitive change (permissions, revocation, delegation): the CEO(s) and the affected account hear about it.
    Task QueueSecurityNoticeAsync(SecurityEvent securityEvent, string subjectName, Guid actorId, Guid? affectedUserId);

    Task QueueInvitationAsync(User user, string token);
    Task QueuePasswordResetAsync(User user, string token);
}

// What a security alert is about; the wording in both languages lives with the service.
public enum SecurityEvent
{
    NewDeviceSignIn,
    PermissionsChanged,
    CertificateRevoked,
    DelegationStarted,
}
