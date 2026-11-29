using Microsoft.AspNetCore.Authorization;

namespace Aiaetar.WebAPI.Authorization;

public sealed class PermissionRequirement(string permission) : IAuthorizationRequirement
{
    public string Permission { get; } = permission;
}
