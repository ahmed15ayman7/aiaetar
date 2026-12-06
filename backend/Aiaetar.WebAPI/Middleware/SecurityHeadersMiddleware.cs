namespace Aiaetar.WebAPI.Middleware;

public class SecurityHeadersMiddleware(RequestDelegate next, IHostEnvironment environment)
{
    public Task InvokeAsync(HttpContext context)
    {
        var headers = context.Response.Headers;
        var strict = !environment.IsDevelopment();

        // Set on the way out, not now: ExceptionMiddleware calls Response.Clear() when it turns an exception into
        // an error body, and Clear() drops headers already set on the response. Anything set here before next()
        // would be gone on exactly the responses that most need it.
        context.Response.OnStarting(() =>
        {
            headers.XContentTypeOptions = "nosniff";
            headers.XFrameOptions = "DENY";

            // Production-only, like UseHsts(): Swagger UI in Development needs a looser script/style policy.
            if (strict)
                headers.ContentSecurityPolicy = "default-src 'none'; frame-ancestors 'none'";

            return Task.CompletedTask;
        });

        return next(context);
    }
}
