using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Entities;

namespace Aiaetar.Data.Security;

// Roles, like accounts, always come from the real database (see DataEnvironment).
public class LiveRoleStore([FromKeyedServices(DataEnvironment.Live)] AiaetarDbContext context, IdentityErrorDescriber? describer = null)
    : RoleStore<Role, AiaetarDbContext, Guid, UserRole, IdentityRoleClaim<Guid>>(context, describer);
