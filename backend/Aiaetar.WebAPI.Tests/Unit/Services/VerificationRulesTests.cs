using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.VerificationService;

namespace Aiaetar.WebAPI.Tests.Unit.Services;

public class VerificationRulesTests
{
    [Theory]
    [InlineData("أحمد", "احمد علي")]
    [InlineData("فاطمه", "فاطمة محمود")]
    [InlineData("عبدالله", "عبد الله محمد")]
    [InlineData("عبد الله", "عبد الله محمد")]
    [InlineData("OMAR", "Omar Khaled")]
    [InlineData("مصطفي", "مصطفى كمال")]
    public void A_first_name_matches_whatever_the_spelling_variant(string typed, string fullName) =>
        NameMatcher.FirstNameMatches(typed, fullName).Should().BeTrue();

    [Theory]
    [InlineData("O", "Omar Khaled")]
    [InlineData("Khaled", "Omar Khaled")]
    [InlineData("Om", "Omar Khaled")]
    [InlineData("", "Omar Khaled")]
    public void Partial_or_later_names_do_not_match(string typed, string fullName) =>
        NameMatcher.FirstNameMatches(typed, fullName).Should().BeFalse();

    [Theory]
    [InlineData("41.33.12.157", "41.33.12.0")]
    [InlineData("::ffff:41.33.12.157", "41.33.12.0")]
    [InlineData("2001:db8:85a3:8d3:1319:8a2e:370:7348", "2001:db8:85a3::")]
    [InlineData("not-an-ip", null)]
    public void Ip_addresses_keep_only_their_network(string ip, string? masked) =>
        IpMasker.Mask(ip).Should().Be(masked);
}
