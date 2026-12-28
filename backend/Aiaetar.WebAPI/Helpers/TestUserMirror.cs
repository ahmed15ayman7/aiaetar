using Microsoft.EntityFrameworkCore;

using Aiaetar.Data.Contexts;

namespace Aiaetar.WebAPI.Helpers;

// Accounts live in the real database, but some test rows point at one (a notification, a bulk-issue upload), so the
// test database keeps a copy of the account rows. Without the password: signing in never reads the copy.
public static class TestUserMirror
{
    private static readonly TimeSpan Freshness = TimeSpan.FromMinutes(1);
    private static readonly SemaphoreSlim Gate = new(1, 1);
    private static DateTime _syncedAt = DateTime.MinValue;

    // shortcut: an account deleted from the real database stays in the copy (test rows may still point at it), and a
    // new account reusing its email would then fail to copy. Remove the old row by hand if that ever happens.
    public static async Task EnsureAsync(IServiceProvider services, Guid userId, CancellationToken cancellationToken)
    {
        var test = services.GetRequiredService<AiaetarDbContext>();
        var now = services.GetRequiredService<TimeProvider>().GetUtcNow().UtcDateTime;
        if (now - _syncedAt < Freshness && await test.Users.IgnoreQueryFilters().AnyAsync(u => u.Id == userId, cancellationToken))
            return;

        await Gate.WaitAsync(cancellationToken);
        try
        {
            var live = services.GetRequiredKeyedService<AiaetarDbContext>(DataEnvironment.Live);
            var users = await live.Users.IgnoreQueryFilters().AsNoTracking().Where(u => u.FacilityId == null).ToListAsync(cancellationToken);
            var copies = await test.Users.IgnoreQueryFilters().ToDictionaryAsync(u => u.Id, cancellationToken);
            foreach (var user in users)
            {
                user.PasswordHash = null;
                if (copies.TryGetValue(user.Id, out var copy))
                    test.Entry(copy).CurrentValues.SetValues(user);
                else
                    test.Users.Add(user);
            }

            await test.SaveChangesAsync(cancellationToken);
            _syncedAt = now;
        }
        finally
        {
            Gate.Release();
        }
    }
}
