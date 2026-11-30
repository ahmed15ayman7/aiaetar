using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.VerificationService.Dtos;

namespace Aiaetar.WebAPI.Helpers;

public static class HttpContextExtensions
{
    // RemoteIpAddress is the real client because UseForwardedHeaders runs first in the pipeline.
    public static ClientInfo GetClientInfo(this HttpContext context) =>
        new(context.Connection.RemoteIpAddress?.ToString(), context.Request.Headers.UserAgent.ToString());

    // The public verification page sends the Turnstile token, once it has shown the human check, in this header.
    public const string ChallengeTokenHeader = "X-Turnstile-Token";

    public static VerificationContext GetVerificationContext(this HttpContext context) =>
        new(context.Connection.RemoteIpAddress?.ToString(), context.Request.Headers.UserAgent.ToString(),
            context.Request.Headers[ChallengeTokenHeader].ToString() is { Length: > 0 } token ? token : null);
}
