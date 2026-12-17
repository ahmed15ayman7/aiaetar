using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.VerificationService.Dtos;

namespace Aiaetar.WebAPI.Helpers;

public static class HttpContextExtensions
{
    // The visitor's address, resolved by ClientAddress (see it for why the container's own address is not enough).
    public static ClientInfo GetClientInfo(this HttpContext context) =>
        new(ClientAddress.Resolve(context), context.Request.Headers.UserAgent.ToString());

    // The public verification page sends the Turnstile token, once it has shown the human check, in this header.
    public const string ChallengeTokenHeader = "X-Turnstile-Token";

    public static VerificationContext GetVerificationContext(this HttpContext context) =>
        new(ClientAddress.Resolve(context), context.Request.Headers.UserAgent.ToString(),
            context.Request.Headers[ChallengeTokenHeader].ToString() is { Length: > 0 } token ? token : null);
}
