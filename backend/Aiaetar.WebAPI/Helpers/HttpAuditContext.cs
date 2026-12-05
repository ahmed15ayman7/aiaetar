using Aiaetar.Data.Auditing;

namespace Aiaetar.WebAPI.Helpers;

// The audit trail's "who and from where", from the current request. Outside a request it is whoever a background
// job acts for (BackgroundAuditActor), else null, which the trail shows as the system. RemoteIpAddress is the real
// client: UseForwardedHeaders runs first.
public sealed class HttpAuditContext(IHttpContextAccessor accessor, BackgroundAuditActor background) : IAuditContext
{
    public Guid? ActorId => accessor.HttpContext is { } http ? http.User.GetUserIdOrNull() : background.ActorId;
    public string? IpAddress => accessor.HttpContext?.Connection.RemoteIpAddress?.ToString();
    public string? OperationId => accessor.HttpContext?.TraceIdentifier ?? background.OperationId;
}
