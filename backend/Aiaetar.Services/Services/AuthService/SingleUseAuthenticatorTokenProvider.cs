using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Caching.Distributed;

using Aiaetar.Data.Entities;

namespace Aiaetar.Services.Services.AuthService;

// An authenticator code works once: someone who sees a code being typed can't reuse it while it is still valid.
public class SingleUseAuthenticatorTokenProvider(IDistributedCache cache) : AuthenticatorTokenProvider<User>
{
    // Identity accepts a code for up to 90 seconds either side of now, so remember it a little longer than that.
    private static readonly DistributedCacheEntryOptions Remember = new() { AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(4) };

    public override async Task<bool> ValidateAsync(string purpose, string token, UserManager<User> manager, User user)
    {
        if (!await base.ValidateAsync(purpose, token, manager, user))
            return false;

        // shortcut: read-then-write, so two requests in the same instant could both pass; use Redis SET NX if that matters.
        var key = $"aiaetar:auth:totp-used:{user.Id}:{token}";
        if (await cache.GetStringAsync(key) is not null)
            return false;

        await cache.SetStringAsync(key, "1", Remember);
        return true;
    }
}
