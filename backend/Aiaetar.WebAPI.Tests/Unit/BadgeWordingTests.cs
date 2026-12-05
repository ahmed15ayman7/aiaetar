using Aiaetar.Services.Services.BadgeService;

namespace Aiaetar.WebAPI.Tests.Unit;

// The guide forbids claiming ISO certification. The catalog and the disclaimer are the only wording the badge
// pages and the API are allowed to use, so they are checked here rather than in an HTTP test.
public class BadgeWordingTests
{
    [Fact]
    public void The_catalog_carries_the_guides_eight_conditions_in_both_languages()
    {
        BadgeConditionCatalog.All.Should().HaveCount(8);
        BadgeConditionCatalog.All.Should().OnlyContain(c => !string.IsNullOrWhiteSpace(c.Title) && !string.IsNullOrWhiteSpace(c.TitleAr));
        BadgeConditionCatalog.All.Select(c => c.Title).Should().OnlyHaveUniqueItems();
        BadgeConditionCatalog.All.Select(c => c.TitleAr).Should().OnlyHaveUniqueItems();
    }

    [Fact]
    public void The_disclaimers_never_claim_iso_certification()
    {
        var wordings = new[] { BadgeWording.DisclaimerEn, BadgeWording.DisclaimerAr };
        foreach (var forbidden in BadgeWording.ForbiddenPhrases)
            wordings.Should().NotContain(text => text.Contains(forbidden, StringComparison.OrdinalIgnoreCase));

        BadgeWording.DisclaimerEn.Should().Contain("not an ISO certificate");
        BadgeWording.DisclaimerAr.Should().Contain("ليس شهادة");
    }
}
