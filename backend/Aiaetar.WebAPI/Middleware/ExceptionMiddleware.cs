using System.Globalization;
using System.Text.Json;

using Microsoft.Extensions.Localization;

using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.WebAPI.Helpers;

namespace Aiaetar.WebAPI.Middleware;

// The one error boundary (CLAUDE.md "Error handling"): decides the HTTP shape of every unexpected failure.
public class ExceptionMiddleware(
    RequestDelegate next,
    ILogger<ExceptionMiddleware> logger,
    IHostEnvironment environment,
    IStringLocalizer<SharedResource> localizer)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public const string CorrelationHeader = "X-Correlation-Id";

    public async Task InvokeAsync(HttpContext context)
    {
        // Every response names its request id, the one the logs carry, so a reported error can be found.
        context.Response.OnStarting(() =>
        {
            context.Response.Headers[CorrelationHeader] = context.TraceIdentifier;
            return Task.CompletedTask;
        });

        try
        {
            await next(context);
        }
        catch (Exception ex) when (!context.Response.HasStarted)
        {
            var culture = await RequestCultureResolver.ResolveAsync(context);
            CultureInfo.CurrentCulture = culture;
            CultureInfo.CurrentUICulture = culture;
            var result = Map(ex);
            if (result.StatusCode >= 500)
                logger.LogError(ex, "Unhandled exception on {Method} {Path} (request {CorrelationId})", context.Request.Method, context.Request.Path, context.TraceIdentifier);
            else
                logger.LogWarning("{ExceptionType} on {Method} {Path}", ex.GetType().Name, context.Request.Method, context.Request.Path);

            // Keep the headers the pipeline already put on this response (HSTS from UseHsts, and anything else an
            // outer middleware set): Clear() drops them, and an error must not be less protected than a success.
            var headers = context.Response.Headers
                .Where(header => !string.IsNullOrEmpty(header.Value.ToString()))
                .ToArray();

            context.Response.Clear();
            foreach (var header in headers)
                context.Response.Headers[header.Key] = header.Value;

            context.Response.StatusCode = result.StatusCode;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsync(JsonSerializer.Serialize(result, JsonOptions));
        }
    }

    private ServiceResult<string> Map(Exception ex) => ex switch
    {
        ValidationException validation => ServiceResult<string>.ValidationError(
            validation.Errors, localizer[ErrorCodes.ValidationFailed]),
        NotFoundException notFound => ServiceResult<string>.NotFound(
            environment.IsDevelopment() ? notFound.Message : localizer[ErrorCodes.ResourceNotFound],
            ErrorCodes.ResourceNotFound),
        _ => environment.IsDevelopment()
            ? new ServiceResult<string>
            {
                Success = false,
                Message = ex.Message,
                ErrorCode = ErrorCodes.ServerError,
                StatusCode = 500,
                Data = ex.ToString(),
            }
            : ServiceResult<string>.ServerError(localizer[ErrorCodes.ServerError]),
    };
}
