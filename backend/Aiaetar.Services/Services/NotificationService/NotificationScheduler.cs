using Microsoft.Extensions.Logging;

using Aiaetar.Data.Entities;
using Aiaetar.Repository.Interfaces;
using Aiaetar.Repository.Specifications.CertificateSpecifications;
using Aiaetar.Repository.Specifications.IdentitySpecifications;
using Aiaetar.Repository.Specifications.NotificationSpecifications;
using Aiaetar.Repository.Specifications.ProgramSpecifications;
using Aiaetar.Services.Authorization;
using Aiaetar.Services.Helper;

namespace Aiaetar.Services.Services.NotificationService;

public class NotificationScheduler(
    IUnitOfWork unitOfWork,
    INotificationService notifications,
    TimeProvider timeProvider,
    ILogger<NotificationScheduler> logger) : INotificationScheduler
{
    // Scope: "8 الصبح، لو فيه حاجة مستنياه بس". Sent during this hour (Cairo) only, so a quiet 8 AM means no digest that day.
    private const int DigestHour = 8;
    private static readonly TimeSpan ExpiryNotice = TimeSpan.FromDays(30);

    public async Task<ScheduledEmails> RunAsync(CancellationToken cancellationToken = default)
    {
        var now = timeProvider.GetUtcNow().UtcDateTime;
        var cairoNow = CairoTime.FromUtc(now);
        var result = new ScheduledEmails(
            await CohortRemindersAsync(DateOnly.FromDateTime(cairoNow).AddDays(1)),
            await ExpiryRemindersAsync(now),
            cairoNow.Hour == DigestHour ? await DigestsAsync(now, cairoNow) : 0);

        if (result.CohortReminders + result.ExpiryReminders + result.Digests > 0)
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
            logger.LogInformation("Scheduled emails: {Cohort} cohort reminders, {Expiry} expiry reminders, {Digests} digests",
                result.CohortReminders, result.ExpiryReminders, result.Digests);
        }

        return result;
    }

    private async Task<int> CohortRemindersAsync(DateOnly tomorrow)
    {
        var enrollments = await unitOfWork.Repository<Enrollment, Guid>().ListAllWithSpecAsync(EnrollmentWithSpecs.StartingOn(tomorrow));
        var pending = await NotYetQueuedAsync(EmailTemplateCatalog.CohortReminder, enrollments.Select(e => e.Id).ToList());
        foreach (var enrollment in enrollments.Where(e => pending.Contains(e.Id)))
            await notifications.QueueCohortReminderAsync(enrollment);
        return pending.Count;
    }

    private async Task<int> ExpiryRemindersAsync(DateTime now)
    {
        var certificates = await unitOfWork.Repository<Certificate, Guid>().ListAllWithSpecAsync(CertificateWithSpecs.ExpiringBetween(now, now.Add(ExpiryNotice)));
        var pending = await NotYetQueuedAsync(EmailTemplateCatalog.ExpiryReminder, certificates.Select(c => c.Id).ToList());
        foreach (var certificate in certificates.Where(c => pending.Contains(c.Id)))
            await notifications.QueueExpiryReminderAsync(certificate);
        return pending.Count;
    }

    private async Task<int> DigestsAsync(DateTime now, DateTime cairoNow)
    {
        var startOfDay = CairoTime.ToUtc(cairoNow.Date);
        if (await unitOfWork.Repository<EmailMessage, Guid>().CountWithSpecAsync(EmailMessageWithSpecs.CreatedSince(EmailTemplateCatalog.DailyDigest, startOfDay)) > 0)
            return 0; // already sent today

        var certificates = await unitOfWork.Repository<Certificate, Guid>().ListAllWithSpecAsync(CertificateWithSpecs.AwaitingApproval());
        var receipts = await unitOfWork.Repository<Enrollment, Guid>().ListAllWithSpecAsync(EnrollmentWithSpecs.ReceiptsWaiting());
        if (certificates.Count == 0 && receipts.Count == 0)
            return 0;

        var oldest = certificates.SelectMany(c => c.Versions).Where(v => v.SubmittedAt != null && v.State == Data.Enums.CertificateVersionState.PendingApproval)
            .Select(v => v.SubmittedAt!.Value)
            .Concat(receipts.Where(r => r.ReceiptSubmittedAt != null).Select(r => r.ReceiptSubmittedAt!.Value))
            .DefaultIfEmpty()
            .Min();

        // The CEO and anyone approving on their behalf right now.
        var recipients = (await unitOfWork.Repository<User, Guid>().ListAllWithSpecAsync(UserWithSpecs.ActiveInRole(RoleTemplates.Ceo))).ToList();
        var delegations = await unitOfWork.Repository<ApprovalDelegation, Guid>().ListAllWithSpecAsync(new ApprovalDelegationWithSpecs(now));
        recipients.AddRange(delegations.Where(d => d.StartsAt <= now && d.Delegate is { IsActive: true }).Select(d => d.Delegate!));

        var distinct = recipients.DistinctBy(u => u.Id).ToList();
        foreach (var user in distinct)
            await notifications.QueueDailyDigestAsync(user, certificates.Count, receipts.Count, oldest == default ? null : oldest);
        return distinct.Count;
    }

    // One query for the whole batch: which of these haven't had this email yet.
    private async Task<HashSet<Guid>> NotYetQueuedAsync(string templateKey, List<Guid> ids)
    {
        if (ids.Count == 0)
            return [];
        var done = await unitOfWork.Repository<EmailMessage, Guid>().ListAllWithSpecAsync(EmailMessageWithSpecs.ForRelated(templateKey, ids));
        return ids.Except(done.Select(m => m.RelatedId!.Value)).ToHashSet();
    }
}
