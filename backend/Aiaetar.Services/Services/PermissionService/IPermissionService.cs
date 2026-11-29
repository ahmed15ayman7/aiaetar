namespace Aiaetar.Services.Services.PermissionService;

public interface IPermissionService
{
    // The live permission set of a user: empty for a missing or deactivated account. Cached, and invalidated
    // by every write that changes it, so a revoked permission stops working on the next request.
    Task<IReadOnlySet<string>> GetEffectivePermissionsAsync(Guid userId, CancellationToken cancellationToken = default);

    Task InvalidateAsync(Guid userId, CancellationToken cancellationToken = default);
}
