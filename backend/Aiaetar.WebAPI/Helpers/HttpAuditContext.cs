using Aiaetar.Data.Auditing;

namespace Aiaetar.WebAPI.Helpers;

// The audit trail's "who and from where", from the current request. Outside a request it is whoever a background
// job acts for (BackgroundAuditActor), else null, which the trail shows as the system. The address is the visitor's,
// resolved by ClientAddress.
public sealed class HttpAuditContext(IHttpContextAccessor accessor, BackgroundAuditActor background) : IAuditContext
{
    public Guid? ActorId => accessor.HttpContext is { } http ? http.User.GetUserIdOrNull() : background.ActorId;
    public string? IpAddress => accessor.HttpContext is { } http ? ClientAddress.Resolve(http) : null;
    public string? OperationId => accessor.HttpContext?.TraceIdentifier ?? background.OperationId;
}
