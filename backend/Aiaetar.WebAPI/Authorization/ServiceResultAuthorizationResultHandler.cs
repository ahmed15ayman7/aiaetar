using System.Text.Json;

using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authorization.Policy;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;

namespace Aiaetar.WebAPI.Authorization;

// 401 and 403 answer in the same ServiceResult shape as every other response, with a stable ErrorCode.
public class ServiceResultAuthorizationResultHandler(IStringLocalizer<SharedResource> localizer) : IAuthorizationMiddlewareResultHandler
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private readonly AuthorizationMiddlewareResultHandler _default = new();

    public async Task HandleAsync(RequestDelegate next, HttpContext context, AuthorizationPolicy policy, PolicyAuthorizationResult authorizeResult)
    {
        if (authorizeResult.Succeeded)
        {
            await _default.HandleAsync(next, context, policy, authorizeResult);
            return;
        }

        ServiceResult result;
        if (authorizeResult.Challenged)
        {
            await context.ChallengeAsync();
            result = ServiceResult.Unauthorized(localizer[ErrorCodes.Unauthorized], ErrorCodes.Unauthorized);
        }
        else
        {
            var code = authorizeResult.AuthorizationFailure?.FailureReasons.Select(r => r.Message).FirstOrDefault() ?? ErrorCodes.Forbidden;
            result = ServiceResult.Forbidden(localizer[code], code);
        }

        context.Response.StatusCode = result.StatusCode;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsync(JsonSerializer.Serialize(result, JsonOptions));
    }
}
