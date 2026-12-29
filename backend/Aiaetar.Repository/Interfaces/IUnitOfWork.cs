using Microsoft.EntityFrameworkCore.Storage;

using Aiaetar.Data.Enums;

namespace Aiaetar.Repository.Interfaces;

public interface IUnitOfWork : IAsyncDisposable
{
    IGenericRepository<TEntity, TKey> Repository<TEntity, TKey>() where TEntity : class;

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

    // No reentrancy guard: a method already inside a transaction must not open another (see patterns/P3).
    Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default);

    // Commits the open transaction; on failure rolls back and rethrows, never swallows.
    Task CommitAsync(CancellationToken cancellationToken = default);

    Task RollbackAsync(CancellationToken cancellationToken = default);

    // Forgets every tracked change, so a failed step's leftovers aren't saved with the next SaveChanges.
    void ClearTracking();

    // Revokes every live session of a user in one statement (logout everywhere, deactivation, password change).
    // Atomic ExecuteUpdate, so it lives here rather than on the generic repository (Architecture rule 3).
    // Marks a refresh token used only if nobody used it first; false means another request won the race.
    Task<bool> TryConsumeRefreshTokenAsync(Guid tokenId, DateTime now, CancellationToken cancellationToken = default);

    // A paid contract cohort covers everyone in it: marks all its registered enrollments paid in one statement.
    Task<int> ConfirmContractEnrollmentsAsync(Guid cohortId, Guid confirmedById, DateTime now, CancellationToken cancellationToken = default);

    // The next serial for a template in a year, atomically: two approvals at once never get the same number.
    Task<int> NextCertificateSerialAsync(string templateCode, int year, CancellationToken cancellationToken = default);

    // The next expense reference number for a year: one atomic upsert, like the certificate counter.
    Task<int> NextExpenseSerialAsync(int year, CancellationToken cancellationToken = default);

    // The next badge number for a standard and year: one atomic upsert, like the certificate counter.
    Task<int> NextBadgeSerialAsync(string standard, int year, CancellationToken cancellationToken = default);
    // floor is only used the first time a kind/year counter is created: it starts above any number already issued
    // before the counter existed, so an old number is never handed out twice.
    Task<int> NextDocumentSerialAsync(string kind, int year, int floor = 0, CancellationToken cancellationToken = default);
    // Records a question the assistant could not answer: a new row, or one more ask of the same question (one upsert).
    Task RecordUnansweredQuestionAsync(string key, string question, DateTime now, Guid? facilityId = null, CancellationToken cancellationToken = default);
    Task IncrementMagazineMetricAsync(string subject, Guid? issueId, Guid? articleId, string kind, DateOnly day, CancellationToken cancellationToken = default);

    // Files a stranger uploaded through the public magazine form (no uploader) that no submission or version uses,
    // created before the cutoff: the writer never sent the form.
    Task<List<Aiaetar.Data.Entities.StoredFile>> ListOrphanSubmissionUploadsAsync(DateTime cutoff, int limit, CancellationToken cancellationToken = default);

    // The certificates checked most often on the public page between from and to (either may be open), most first.
    Task<List<(Guid CertificateId, int Count)>> TopVerifiedCertificatesAsync(DateTime? from, DateTime? to, int take, CancellationToken cancellationToken = default);

    // How many requests each registration page has in each status, grouped in the database.
    Task<List<(Guid PageId, Aiaetar.Data.Enums.RegistrationStatus Status, int Count)>> CountRegistrationsAsync(CancellationToken cancellationToken = default);

    // Deletes one file row. False when something still points at it (the foreign key refuses) or it is gone.
    Task<bool> TryDeleteFileRowAsync(Guid fileId, CancellationToken cancellationToken = default);

    // Claims a pending certificate PDF for rendering by counting the attempt, only if no other worker counted it
    // first. Lets more than one API instance run the PDF job without rendering the same version twice.
    Task<bool> TryClaimPdfRenderAsync(Guid versionId, int expectedAttempts, DateTime now, CancellationToken cancellationToken = default);

    // Claims an outbox message for one send attempt (counts the attempt and moves its next try to leaseUntil), only
    // if no other worker claimed it first. Lets more than one API instance send mail without sending twice.
    Task<bool> TryClaimEmailAsync(Guid messageId, int expectedAttempts, DateTime leaseUntil, DateTime now, CancellationToken cancellationToken = default);

    // Puts a failed message back in the outbox, only if it is still failed: two clicks cannot queue it twice.
    Task<bool> TryRequeueFailedEmailAsync(Guid messageId, DateTime now, CancellationToken cancellationToken = default);

    Task<int> RevokeUserSessionsAsync(Guid userId, DateTime now, Guid? exceptSessionId = null, CancellationToken cancellationToken = default);

    // The whole bell in one statement, rather than a query and a save per row.
    Task<int> MarkInAppNotificationsReadAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default);

    // Retention: read rows go after readBefore, unread ones after unreadBefore (both configured).
    Task<int> DeleteInAppNotificationsAsync(DateTime readBefore, DateTime unreadBefore, CancellationToken cancellationToken = default);

    // Moves a confirmed bulk issue (or one interrupted before staleBefore) to Running, only if no other worker took it first.
    Task<bool> TryClaimBulkIssueAsync(Guid jobId, DateTime now, DateTime staleBefore, CancellationToken cancellationToken = default);

    // The home dashboard: certificates per stored status in one grouped query, and the issue times since a moment
    // (the caller groups them by Cairo month, which SQL can't do the same way on Postgres and SQLite).
    Task<Dictionary<CertificateStatus, int>> CountCertificatesByStatusAsync(CancellationToken cancellationToken = default);
    Task<List<DateTime>> ListCertificateIssueTimesAsync(DateTime fromUtc, CancellationToken cancellationToken = default);

    // For the readiness probe: can the database be reached right now.
    Task<bool> CanConnectAsync(CancellationToken cancellationToken = default);

    // Writes records read from the other database (test → live): a row with the same Id is overwritten, the others are
    // inserted. Only their own columns are copied, never what their navigations hold. Saved with SaveChangesAsync.
    Task CopyInAsync<TEntity>(IReadOnlyCollection<TEntity> sources, CancellationToken cancellationToken = default) where TEntity : class;

    // Deletes, in one statement, the child rows of these parents (a programme's modules, before its copy's go in).
    Task<int> DeleteChildrenAsync<TEntity>(string foreignKey, IReadOnlyCollection<Guid> parentIds, CancellationToken cancellationToken = default) where TEntity : class;
}
