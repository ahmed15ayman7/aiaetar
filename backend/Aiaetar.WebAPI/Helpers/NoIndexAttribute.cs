using Microsoft.AspNetCore.Mvc.Filters;

namespace Aiaetar.WebAPI.Helpers;

// Scope: verification results are never indexed by search engines.
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class NoIndexAttribute : ActionFilterAttribute
{
    public override void OnResultExecuting(ResultExecutingContext context) =>
        context.HttpContext.Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
}
