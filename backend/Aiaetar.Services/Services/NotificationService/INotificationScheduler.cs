namespace Aiaetar.Services.Services.NotificationService;

// The emails nobody clicks a button for: the day-before cohort reminder, the 30-day expiry reminder and the CEO's
// 8 AM digest. Run every few minutes by NotificationSchedulerJob; each email goes out once.
public interface INotificationScheduler
{
    Task<ScheduledEmails> RunAsync(CancellationToken cancellationToken = default);
}

public sealed record ScheduledEmails(int CohortReminders, int ExpiryReminders, int Digests);
