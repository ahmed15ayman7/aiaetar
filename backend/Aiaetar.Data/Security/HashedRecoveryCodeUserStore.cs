using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Security;

// Identity keeps 2FA recovery codes as plain text; this keeps only a keyed hash of each, so a copy of the
// database can't be used to pass the second factor. Accounts always live in the real database, never the test one.
public class HashedRecoveryCodeUserStore([FromKeyedServices(DataEnvironment.Live)] AiaetarDbContext context, IFieldEncryptor encryptor, IdentityErrorDescriber? describer = null)
    : UserStore<User, Role, AiaetarDbContext, Guid, IdentityUserClaim<Guid>, UserRole, IdentityUserLogin<Guid>, IdentityUserToken<Guid>, IdentityRoleClaim<Guid>, IdentityUserPasskey<Guid>>(context, describer)
{
    public override Task ReplaceCodesAsync(User user, IEnumerable<string> recoveryCodes, CancellationToken cancellationToken) =>
        base.ReplaceCodesAsync(user, recoveryCodes.Select(Hash), cancellationToken);

    public override Task<bool> RedeemCodeAsync(User user, string code, CancellationToken cancellationToken) =>
        base.RedeemCodeAsync(user, Hash(code), cancellationToken);

    private string Hash(string code) => encryptor.Hash("recovery-code:" + code.Trim().ToUpperInvariant());
}
