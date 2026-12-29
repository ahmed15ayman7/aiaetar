using System.Collections.Concurrent;

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;
using Aiaetar.Data.Enums;
using Aiaetar.Repository.Interfaces;

namespace Aiaetar.Repository.Repositories;

public class UnitOfWork(AiaetarDbContext context) : IUnitOfWork
{
    private readonly ConcurrentDictionary<Type, object> _repositories = new();
    private IDbContextTransaction? _transaction;

    public IGenericRepository<TEntity, TKey> Repository<TEntity, TKey>() where TEntity : class =>
        (IGenericRepository<TEntity, TKey>)_repositories.GetOrAdd(
            typeof(TEntity),
            _ => new GenericRepository<TEntity, TKey>(context));

    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) =>
        context.SaveChangesAsync(cancellationToken);

    public async Task CopyInAsync<TEntity>(IReadOnlyCollection<TEntity> sources, CancellationToken cancellationToken = default) where TEntity : class
    {
        if (sources.Count == 0)
            return;

        var entityType = context.Model.FindEntityType(typeof(TEntity))!;
        var key = entityType.FindPrimaryKey()!.Properties.Single().PropertyInfo!;
        var ids = sources.Select(s => (Guid)key.GetValue(s)!).ToList();
        // Ignoring filters: a row soft-deleted here comes back with the copy's values rather than colliding on its key.
        var existing = await context.Set<TEntity>().IgnoreQueryFilters()
            .Where(e => ids.Contains(EF.Property<Guid>(e, key.Name)))
            .ToDictionaryAsync(e => (Guid)key.GetValue(e)!, cancellationToken);

        foreach (var source in sources)
        {
            if (existing.TryGetValue((Guid)key.GetValue(source)!, out var row))
            {
                context.Entry(row).CurrentValues.SetValues(source);
                continue;
            }

            var copy = Activator.CreateInstance<TEntity>();
            foreach (var property in entityType.GetProperties())
                if (property.PropertyInfo is { } info)
                    info.SetValue(copy, info.GetValue(source));
            context.Add(copy);
        }
    }

    public Task<int> DeleteChildrenAsync<TEntity>(string foreignKey, IReadOnlyCollection<Guid> parentIds, CancellationToken cancellationToken = default) where TEntity : class =>
        parentIds.Count == 0
            ? Task.FromResult(0)
            : context.Set<TEntity>().Where(e => parentIds.Contains(EF.Property<Guid>(e, foreignKey))).ExecuteDeleteAsync(cancellationToken);

    public async Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        _transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        return _transaction;
    }

    public async Task CommitAsync(CancellationToken cancellationToken = default)
    {
        if (_transaction is null)
            throw new InvalidOperationException("CommitAsync was called without an open transaction.");

        try
        {
            await _transaction.CommitAsync(cancellationToken);
        }
        catch
        {
            await _transaction.RollbackAsync(cancellationToken);
            throw;
        }
        finally
        {
            await _transaction.DisposeAsync();
            _transaction = null;
        }
    }

    public async Task RollbackAsync(CancellationToken cancellationToken = default)
    {
        if (_transaction is null)
            return;

        await _transaction.RollbackAsync(cancellationToken);
        await _transaction.DisposeAsync();
        _transaction = null;
    }

    public async Task<bool> TryConsumeRefreshTokenAsync(Guid tokenId, DateTime now, CancellationToken cancellationToken = default) =>
        await context.RefreshTokens
            .Where(x => x.Id == tokenId && x.ConsumedAt == null)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(x => x.ConsumedAt, now).SetProperty(x => x.UpdatedAt, now),
                cancellationToken) == 1;

    public async Task<bool> TryClaimEmailAsync(Guid messageId, int expectedAttempts, DateTime leaseUntil, DateTime now,
        CancellationToken cancellationToken = default) =>
        await context.EmailMessages
            .Where(x => x.Id == messageId && x.Status == EmailStatus.Pending && x.Attempts == expectedAttempts && x.NextAttemptAt <= now)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(x => x.Attempts, expectedAttempts + 1)
                    .SetProperty(x => x.NextAttemptAt, leaseUntil)
                    .SetProperty(x => x.UpdatedAt, now),
                cancellationToken) == 1;

    public async Task<bool> TryRequeueFailedEmailAsync(Guid messageId, DateTime now, CancellationToken cancellationToken = default) =>
        await context.EmailMessages
            .Where(x => x.Id == messageId && x.Status == EmailStatus.Failed)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(x => x.Status, EmailStatus.Pending)
                    .SetProperty(x => x.Attempts, 0)
                    .SetProperty(x => x.NextAttemptAt, now)
                    .SetProperty(x => x.UpdatedAt, now),
                cancellationToken) == 1;

    public void ClearTracking() => context.ChangeTracker.Clear();

    public Task<List<Aiaetar.Data.Entities.StoredFile>> ListOrphanSubmissionUploadsAsync(DateTime cutoff, int limit, CancellationToken cancellationToken = default) =>
        context.Files.AsNoTracking()
            .Where(f => f.Bucket == FileBucket.Documents
                && f.UploadedById == Guid.Empty
                && f.CreatedAt < cutoff
                && !context.MagazineSubmissions.Any(s => s.FileId == f.Id)
                && !context.MagazineSubmissionVersions.Any(v => v.FileId == f.Id))
            .OrderBy(f => f.CreatedAt)
            .Take(limit)
            .ToListAsync(cancellationToken);

    // Grouped in the database (served by the CertificateId and At indexes); only the top rows come back.
    public async Task<List<(Guid CertificateId, int Count)>> TopVerifiedCertificatesAsync(DateTime? from, DateTime? to, int take, CancellationToken cancellationToken = default)
    {
        var rows = await context.VerificationAttempts.AsNoTracking()
            .Where(a => a.CertificateId != null && (from == null || a.At >= from) && (to == null || a.At < to))
            .GroupBy(a => a.CertificateId!.Value)
            .Select(g => new { CertificateId = g.Key, Count = g.Count() })
            .OrderByDescending(g => g.Count)
            .ThenBy(g => g.CertificateId)
            .Take(take)
            .ToListAsync(cancellationToken);
        return rows.Select(r => (r.CertificateId, r.Count)).ToList();
    }

    public async Task<List<(Guid PageId, Aiaetar.Data.Enums.RegistrationStatus Status, int Count)>> CountRegistrationsAsync(CancellationToken cancellationToken = default)
    {
        var rows = await context.Registrations.AsNoTracking()
            .GroupBy(r => new { r.PageId, r.Status })
            .Select(g => new { g.Key.PageId, g.Key.Status, Count = g.Count() })
            .ToListAsync(cancellationToken);
        return rows.Select(r => (r.PageId, r.Status, r.Count)).ToList();
    }

    public async Task<bool> TryDeleteFileRowAsync(Guid fileId, CancellationToken cancellationToken = default)
    {
        try
        {
            return await context.Files.Where(f => f.Id == fileId).ExecuteDeleteAsync(cancellationToken) == 1;
        }
        catch (DbUpdateException)
        {
            return false;
        }
    }

    public async Task<bool> TryClaimPdfRenderAsync(Guid versionId, int expectedAttempts, DateTime now, CancellationToken cancellationToken = default) =>
        await context.CertificateVersions
            .Where(x => x.Id == versionId && x.PdfStatus == PdfStatus.Pending && x.PdfAttempts == expectedAttempts)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(x => x.PdfAttempts, expectedAttempts + 1).SetProperty(x => x.UpdatedAt, now),
                cancellationToken) == 1;

    public Task<int> ConfirmContractEnrollmentsAsync(Guid cohortId, Guid confirmedById, DateTime now, CancellationToken cancellationToken = default) =>
        context.Enrollments
            .Where(x => x.CohortId == cohortId && x.PaymentStatus != PaymentStatus.Confirmed)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(x => x.PaymentStatus, PaymentStatus.Confirmed)
                    .SetProperty(x => x.PaidAmount, 0m)
                    .SetProperty(x => x.PaymentDecidedById, confirmedById)
                    .SetProperty(x => x.PaymentDecidedAt, now)
                    .SetProperty(x => x.UpdatedAt, now)
                    .SetProperty(x => x.RowVersion, Guid.NewGuid().ToByteArray()),
                cancellationToken);

    // One upsert statement: the row lock makes concurrent callers queue, and each gets its own value back.
    // Works on Postgres and SQLite (both support ON CONFLICT … RETURNING).
    public async Task<int> NextCertificateSerialAsync(string templateCode, int year, CancellationToken cancellationToken = default) =>
        (await context.Database.SqlQuery<int>($"""
            INSERT INTO "CertificateSerialCounters" ("TemplateCode", "Year", "LastValue") VALUES ({templateCode}, {year}, 1)
            ON CONFLICT ("TemplateCode", "Year") DO UPDATE SET "LastValue" = "CertificateSerialCounters"."LastValue" + 1
            RETURNING "LastValue" AS "Value"
            """).ToListAsync(cancellationToken)).Single();

    public async Task<int> NextExpenseSerialAsync(int year, CancellationToken cancellationToken = default) =>
        (await context.Database.SqlQuery<int>($"""
            INSERT INTO "ExpenseSerialCounters" ("Year", "LastValue") VALUES ({year}, 1)
            ON CONFLICT ("Year") DO UPDATE SET "LastValue" = "ExpenseSerialCounters"."LastValue" + 1
            RETURNING "LastValue" AS "Value"
            """).ToListAsync(cancellationToken)).Single();

    public async Task<int> NextBadgeSerialAsync(string standard, int year, CancellationToken cancellationToken = default) =>
        (await context.Database.SqlQuery<int>($"""
            INSERT INTO "BadgeSerialCounters" ("Standard", "Year", "LastValue") VALUES ({standard}, {year}, 1)
            ON CONFLICT ("Standard", "Year") DO UPDATE SET "LastValue" = "BadgeSerialCounters"."LastValue" + 1
            RETURNING "LastValue" AS "Value"
            """).ToListAsync(cancellationToken)).Single();

    public async Task<int> NextDocumentSerialAsync(string kind, int year, int floor = 0, CancellationToken cancellationToken = default) =>
        (await context.Database.SqlQuery<int>($"""
            INSERT INTO "DocumentSerialCounters" ("Kind", "Year", "LastValue")
            VALUES ({kind}, {year}, CASE WHEN {floor} > 1 THEN {floor} ELSE 1 END)
            ON CONFLICT ("Kind", "Year") DO UPDATE SET "LastValue" = "DocumentSerialCounters"."LastValue" + 1
            RETURNING "LastValue" AS "Value"
            """).ToListAsync(cancellationToken)).Single();

    public async Task RecordUnansweredQuestionAsync(string key, string question, DateTime now, Guid? facilityId = null, CancellationToken cancellationToken = default) =>
        await context.Database.ExecuteSqlAsync($"""
            INSERT INTO "UnansweredQuestions" ("Id", "FacilityId", "Question", "Key", "Count", "FirstAskedAt", "LastAskedAt")
            VALUES ({Guid.CreateVersion7()}, {facilityId}, {question}, {key}, 1, {now}, {now})
            ON CONFLICT ("Key") DO UPDATE SET "Count" = "UnansweredQuestions"."Count" + 1, "LastAskedAt" = {now}
            """, cancellationToken);

    public async Task IncrementMagazineMetricAsync(string subject, Guid? issueId, Guid? articleId, string kind, DateOnly day, CancellationToken cancellationToken = default) =>
        await context.Database.ExecuteSqlAsync($"""
            INSERT INTO "MagazineMetrics" ("Id", "Subject", "IssueId", "ArticleId", "Kind", "Day", "Count")
            VALUES ({Guid.CreateVersion7()}, {subject}, {issueId}, {articleId}, {kind}, {day}, 1)
            ON CONFLICT ("Subject", "Kind", "Day") DO UPDATE SET "Count" = "MagazineMetrics"."Count" + 1
            """, cancellationToken);

    public async Task<bool> TryClaimBulkIssueAsync(Guid jobId, DateTime now, DateTime staleBefore, CancellationToken cancellationToken = default) =>
        await context.BulkIssueJobs
            .Where(x => x.Id == jobId
                && (x.Status == BulkIssueStatus.Queued || (x.Status == BulkIssueStatus.Running && x.UpdatedAt < staleBefore)))
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(x => x.Status, BulkIssueStatus.Running).SetProperty(x => x.UpdatedAt, now),
                cancellationToken) == 1;

    public Task<Dictionary<CertificateStatus, int>> CountCertificatesByStatusAsync(CancellationToken cancellationToken = default) =>
        context.Set<Certificate>().GroupBy(c => c.Status).ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

    // shortcut: loads one timestamp per issued certificate since fromUtc; move to a per-day rollup table past ~100k a year.
    public Task<List<DateTime>> ListCertificateIssueTimesAsync(DateTime fromUtc, CancellationToken cancellationToken = default) =>
        context.Set<Certificate>().Where(c => c.IssuedAt >= fromUtc).Select(c => c.IssuedAt!.Value).ToListAsync(cancellationToken);

    public Task<bool> CanConnectAsync(CancellationToken cancellationToken = default) => context.Database.CanConnectAsync(cancellationToken);

    public Task<int> MarkInAppNotificationsReadAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default) =>
        context.InAppNotifications
            .Where(x => x.UserId == userId && x.ReadAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.ReadAt, now), cancellationToken);

    public Task<int> DeleteInAppNotificationsAsync(DateTime readBefore, DateTime unreadBefore, CancellationToken cancellationToken = default) =>
        context.InAppNotifications
            .Where(x => (x.ReadAt != null && x.CreatedAt < readBefore) || (x.ReadAt == null && x.CreatedAt < unreadBefore))
            .ExecuteDeleteAsync(cancellationToken);

    public Task<int> RevokeUserSessionsAsync(Guid userId, DateTime now, Guid? exceptSessionId = null, CancellationToken cancellationToken = default) =>
        context.UserSessions
            .Where(x => x.UserId == userId && x.RevokedAt == null && x.ExpiresAt > now
                && (exceptSessionId == null || x.Id != exceptSessionId))
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(x => x.RevokedAt, now).SetProperty(x => x.UpdatedAt, now),
                cancellationToken);

    public async ValueTask DisposeAsync()
    {
        if (_transaction is not null)
            await _transaction.DisposeAsync();
        GC.SuppressFinalize(this);
    }
}
