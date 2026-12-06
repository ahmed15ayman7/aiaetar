using Aiaetar.Data.Entities;
using Aiaetar.Repository.Specifications.Paginated;

namespace Aiaetar.Repository.Specifications.NotificationSpecifications;

// In-app notifications belong to one person, so every shape here takes the recipient and filters on it
// (CLAUDE.md Architecture rule 12).
public class InAppNotificationWithSpecs : BaseSpecification<InAppNotification>
{
    // The bell: newest first, and the same filter without paging for the total.
    public InAppNotificationWithSpecs(Guid userId, bool unreadOnly, PaginationSpecification paging)
        : base(OwnedBy(userId, unreadOnly))
    {
        ApplyOrderByDescending(x => x.CreatedAt);
        ApplyPaging(paging.PageSize * (paging.PageIndex - 1), paging.PageSize);
    }

    public InAppNotificationWithSpecs(Guid userId, bool unreadOnly)
        : base(OwnedBy(userId, unreadOnly))
    {
    }

    // One of this person's own rows: marking it read can never reach someone else's.
    public InAppNotificationWithSpecs(Guid userId, Guid id)
        : base(x => x.UserId == userId && x.Id == id)
    {
    }

    // "Has this person already been told about this?" - one event is one row per person.
    public static InAppNotificationWithSpecs ByDedupeKey(string dedupeKey, IReadOnlyCollection<Guid> userIds) =>
        new(x => x.DedupeKey == dedupeKey && userIds.Contains(x.UserId));

    private InAppNotificationWithSpecs(System.Linq.Expressions.Expression<Func<InAppNotification, bool>> criteria)
        : base(criteria)
    {
    }

    private static System.Linq.Expressions.Expression<Func<InAppNotification, bool>> OwnedBy(Guid userId, bool unreadOnly) =>
        x => x.UserId == userId && (!unreadOnly || x.ReadAt == null);
}
