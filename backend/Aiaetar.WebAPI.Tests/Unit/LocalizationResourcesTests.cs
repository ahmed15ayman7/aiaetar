using System.Globalization;

using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;

using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;

namespace Aiaetar.WebAPI.Tests.Unit;

// Scaffold edge case 10: if the ar satellite assembly is missing, Arabic requests silently get English.
public class LocalizationResourcesTests
{
    [Theory]
    [InlineData(ErrorCodes.ValidationFailed)]
    [InlineData(ErrorCodes.ServerError)]
    [InlineData(ErrorCodes.ResourceNotFound)]
    [InlineData(ErrorCodes.Unauthorized)]
    [InlineData(ErrorCodes.Forbidden)]
    [InlineData(ErrorCodes.RateLimitExceeded)]
    public void Every_foundation_key_resolves_in_English_and_Arabic(string key)
    {
        var localizer = CreateLocalizer();

        var english = Resolve(localizer, "en", key);
        var arabic = Resolve(localizer, "ar", key);

        english.ResourceNotFound.Should().BeFalse();
        arabic.ResourceNotFound.Should().BeFalse();
        arabic.Value.Should().NotBe(english.Value);
    }

    private static IStringLocalizer<SharedResource> CreateLocalizer() =>
        new ServiceCollection()
            .AddLogging()
            .AddLocalization()
            .BuildServiceProvider()
            .GetRequiredService<IStringLocalizer<SharedResource>>();

    private static LocalizedString Resolve(IStringLocalizer localizer, string culture, string key)
    {
        var previous = CultureInfo.CurrentUICulture;
        CultureInfo.CurrentUICulture = new CultureInfo(culture);
        try
        {
            return localizer[key];
        }
        finally
        {
            CultureInfo.CurrentUICulture = previous;
        }
    }
}
