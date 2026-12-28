using System.Collections;
using System.Globalization;
using System.Reflection;
using System.Text.Json;

using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;

using Aiaetar.Data.Entities;
using Aiaetar.Data.Security;

namespace Aiaetar.Data.Auditing;

// Writes an AuditEntry for every row added, changed or deleted, inside the same SaveChanges (so the change and
// its record commit together). Bulk statements (ExecuteUpdate, raw SQL) bypass it; their callers record what
// matters themselves.
public sealed class AuditInterceptor(IAuditContext context) : SaveChangesInterceptor
{
    private const string Masked = "•••";
    private const int MaxValueLength = 500;

    // Logs of their own, or bookkeeping that would drown the trail (sessions, tokens, the outbox, counters).
    private static readonly HashSet<Type> IgnoredTypes =
    [
        typeof(AuditEntry), typeof(EmailMessage), typeof(VerificationAttempt), typeof(UserSession), typeof(RefreshToken),
        typeof(CertificateSerialCounter), typeof(IdentityUserToken<Guid>), typeof(IdentityUserClaim<Guid>),
        typeof(IdentityUserLogin<Guid>), typeof(IdentityRoleClaim<Guid>), typeof(BulkIssueRow), typeof(WebhookDelivery),
        typeof(FacilityManualPage),
        // Its key is the raw credential id; PasskeyService writes PasskeyAdded / PasskeyRemoved instead.
        typeof(IdentityUserPasskey<Guid>), typeof(IdentityPasskeyData),
    ];

    // Change on every save, or derived from other fields: noise, not history.
    private static readonly HashSet<string> IgnoredProperties =
    [
        "UpdatedAt", "RowVersion", "ConcurrencyStamp", "SecurityStamp", "LastLoginAt", "LastUsedAt", "AccessFailedCount",
        "SearchText", "NormalizedEmail", "NormalizedUserName", "NormalizedName", "ProcessedRows", "SucceededRows", "FailedRows",
        "PagesRead", "NextAttemptAt", "Attempts",
    ];

    public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
    {
        Capture(eventData.Context);
        return base.SavingChanges(eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(DbContextEventData eventData, InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        Capture(eventData.Context);
        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    private void Capture(DbContext? db)
    {
        if (db is null)
            return;

        db.ChangeTracker.DetectChanges();
        var now = DateTime.UtcNow;
        var records = new List<AuditEntry>();
        foreach (var entry in db.ChangeTracker.Entries().ToList())
        {
            if (entry.Entity is AuditEntry explicitEntry && entry.State == EntityState.Added)
            {
                Stamp(explicitEntry); // events written by services get the same who/where/operation
                continue;
            }

            if (entry.State is not (EntityState.Added or EntityState.Modified or EntityState.Deleted) || IgnoredTypes.Contains(entry.Metadata.ClrType))
                continue;

            var changes = Changes(entry);
            if (entry.State == EntityState.Modified && changes.Count == 0)
                continue;

            records.Add(Stamp(new AuditEntry
            {
                At = now,
                Action = entry.State switch { EntityState.Added => "Created", EntityState.Deleted => "Deleted", _ => "Updated" },
                Entity = entry.Metadata.ClrType.Name.Split('`')[0],
                EntityId = string.Join(",", entry.Metadata.FindPrimaryKey()!.Properties.Select(p => Format(entry.Property(p.Name).CurrentValue))),
                Changes = changes,
            }));
        }

        db.AddRange(records);
    }

    private AuditEntry Stamp(AuditEntry record)
    {
        record.ActorId ??= context.ActorId;
        record.IpAddress ??= context.IpAddress;
        record.OperationId ??= context.OperationId;
        return record;
    }

    private static Dictionary<string, string?[]> Changes(EntityEntry entry)
    {
        var changes = new Dictionary<string, string?[]>();
        foreach (var property in entry.Properties)
        {
            var metadata = property.Metadata;
            if (IgnoredProperties.Contains(metadata.Name) || metadata.ClrType == typeof(byte[]) || metadata.IsPrimaryKey())
                continue;

            var before = entry.State == EntityState.Added ? null : property.OriginalValue;
            var after = entry.State == EntityState.Deleted ? null : property.CurrentValue;
            if (entry.State == EntityState.Modified && (metadata.GetValueComparer()?.Equals(before, after) ?? Equals(before, after)))
                continue;
            if (before is null && after is null)
                continue;

            var sensitive = IsSensitive(metadata.PropertyInfo, metadata.Name);
            changes[CamelCase(metadata.Name)] = [sensitive ? Mask(before) : Format(before), sensitive ? Mask(after) : Format(after)];
        }

        return changes;
    }

    // Encrypted personal data (ID numbers, phones, email bodies) and every hash: the trail says it changed, not what to.
    private static bool IsSensitive(PropertyInfo? property, string name) =>
        property?.GetCustomAttribute<EncryptedAttribute>() is not null || name.EndsWith("Hash", StringComparison.Ordinal);

    private static string? Mask(object? value) => value is null ? null : Masked;

    private static string? Format(object? value)
    {
        var text = value switch
        {
            null => null,
            string s => s,
            DateTime d => d.ToString("O", CultureInfo.InvariantCulture),
            DateOnly d => d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
            bool b => b ? "true" : "false",
            IFormattable f => f.ToString(null, CultureInfo.InvariantCulture),
            IEnumerable collection => JsonSerializer.Serialize(collection),
            _ => value.ToString(),
        };
        return text is { Length: > MaxValueLength } ? text[..MaxValueLength] + "…" : text;
    }

    private static string CamelCase(string name) => char.ToLowerInvariant(name[0]) + name[1..];
}
