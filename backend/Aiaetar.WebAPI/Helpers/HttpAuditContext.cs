using Aiaetar.Data.Auditing;

namespace Aiaetar.WebAPI.Helpers;

// The audit trail's "who and from where", from the current request. Null outside a request (background jobs,
// startup), which the trail shows as the system. RemoteIpAddress is the real client: UseForwardedHeaders runs first.
public sealed class HttpAuditContext(IHttpContextAccessor accessor) : IAuditContext
{
    public Guid? ActorId => accessor.HttpContext?.User.GetUserIdOrNull();
    public string? IpAddress => accessor.HttpContext?.Connection.RemoteIpAddress?.ToString();
    public string? OperationId => accessor.HttpContext?.TraceIdentifier;
}
