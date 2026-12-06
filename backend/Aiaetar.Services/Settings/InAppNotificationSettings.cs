using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Services.Settings;

// Retention for the bell, so it is one number to change rather than a constant buried in a job.
public class InAppNotificationSettings
{
    public const string SectionName = "Notifications:InApp";

    // A notification that was read has done its job.
    [Range(1, 3650)]
    public int ReadRetentionDays { get; set; } = 30;

    // An unread one is kept longer: nobody should open the bell after a fortnight away and find it empty.
    [Range(1, 3650)]
    public int UnreadRetentionDays { get; set; } = 90;

    // What the bell shows at once, and the largest page the API accepts.
    [Range(5, 100)]
    public int PageSize { get; set; } = 20;
}
