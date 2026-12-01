using System.ComponentModel.DataAnnotations;

using Aiaetar.Services.Settings;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

public class UrlSettingsTests
{
    [Theory]
    [InlineData("https://aiaetar.com", "verify/ABC")]
    [InlineData("https://aiaetar.com/", "/verify/ABC")]
    public void Links_join_cleanly_whatever_the_slashes(string site, string path) =>
        new UrlSettings { Site = site }.SiteLink(path).Should().Be("https://aiaetar.com/verify/ABC");

    [Fact]
    public void A_malformed_url_fails_validation_so_the_api_refuses_to_start()
    {
        var settings = new UrlSettings { Site = "aiaetar.com/verify", Admin = "" };
        var errors = new List<ValidationResult>();

        Validator.TryValidateObject(settings, new ValidationContext(settings), errors, validateAllProperties: true).Should().BeFalse();
        errors.SelectMany(e => e.MemberNames).Should().BeEquivalentTo("Site", "Admin");
    }
}
