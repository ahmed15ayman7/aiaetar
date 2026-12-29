using System.Text.Json;

using Microsoft.Extensions.Localization;

using Aiaetar.Data.Contexts;
using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.PortalService;
using Aiaetar.WebAPI.Extensions;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Middleware;

// Runs after authorization. Test data is for signed-in staff only: an anonymous caller, a partner key or a facility's account asking for it
// is refused, so the public site and partners only ever see real data. A request for test on a deployment without a
// test database is refused too, rather than quietly writing to the real one.
public sealed class TestEnvironmentMiddleware(RequestDelegate next)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task InvokeAsync(HttpContext context, DataEnvironment environment, IStringLocalizer<SharedResource> localizer, IPortalAccess portal)
    {
        if (DatabaseServiceExtension.WantsTest(context))
        {
            var code = !environment.TestAvailable ? "Environment.TestUnavailable"
                : context.User.GetUserIdOrNull() is not { } userId || await portal.IsFacilityAccountAsync(userId) ? "Environment.TestNotAllowed"
                : null;
            if (code is not null)
            {
                var result = ServiceResult.Fail(localizer[code], code);
                context.Response.StatusCode = result.StatusCode;
                context.Response.ContentType = "application/json";
                await context.Response.WriteAsync(JsonSerializer.Serialize(result, JsonOptions));
                return;
            }

            await TestUserMirror.EnsureAsync(context.RequestServices, context.User.GetUserId(), context.RequestAborted);
        }

        await next(context);
    }
}
