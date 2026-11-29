using System.Globalization;

using Microsoft.AspNetCore.Localization;
using Microsoft.Extensions.Options;

namespace Aiaetar.WebAPI.Helpers;

// UseRateLimiter and ExceptionMiddleware sit before UseRequestLocalization in the pipeline (scaffold order), and
// a culture set further in doesn't flow back out to them. They call this to answer in the caller's language.
// It returns the culture instead of setting it: a culture set inside an async method is lost when it returns.
public static class RequestCultureResolver
{
    public static async Task<CultureInfo> ResolveAsync(HttpContext context)
    {
        var options = context.RequestServices.GetRequiredService<IOptions<RequestLocalizationOptions>>().Value;
        var supported = options.SupportedUICultures ?? [];
        var culture = options.DefaultRequestCulture.UICulture;

        foreach (var provider in options.RequestCultureProviders)
        {
            var result = await provider.DetermineProviderCultureResult(context);
            var match = result?.UICultures
                .Select(c => supported.FirstOrDefault(s => c.Value != null && c.Value.StartsWith(s.TwoLetterISOLanguageName, StringComparison.OrdinalIgnoreCase)))
                .FirstOrDefault(c => c is not null);
            if (match is not null)
            {
                culture = match;
                break;
            }
        }

        return culture;
    }
}
