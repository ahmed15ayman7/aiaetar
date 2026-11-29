using Aiaetar.Services.Helper;

namespace Aiaetar.WebAPI.Helpers;

public static class HttpContextExtensions
{
    // RemoteIpAddress is the real client because UseForwardedHeaders runs first in the pipeline.
    public static ClientInfo GetClientInfo(this HttpContext context) =>
        new(context.Connection.RemoteIpAddress?.ToString(), context.Request.Headers.UserAgent.ToString());
}
