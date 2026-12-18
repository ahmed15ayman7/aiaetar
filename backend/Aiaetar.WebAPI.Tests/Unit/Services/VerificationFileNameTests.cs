namespace Aiaetar.WebAPI.Tests.Unit.Services;

using Aiaetar.Services.Services.VerificationService;

// The file a visitor downloads from the verify page: the institute's prefix, once.
public class VerificationFileNameTests
{
    [Theory]
    [InlineData("AIAETAR-QLE-2026-0001", "AIAETAR-QLE-2026-0001.pdf")]      // the award numbering already carries it
    [InlineData("aiaetar-QLE-2026-0001", "aiaetar-QLE-2026-0001.pdf")]      // and it is recognised in any case
    [InlineData("QLF-004-2026-00001", "AIAETAR-QLF-004-2026-00001.pdf")]    // the older numbering does not
    [InlineData("APP-010-2026-00001", "AIAETAR-APP-010-2026-00001.pdf")]
    public void The_prefix_appears_once(string serial, string expected) =>
        Assert.Equal(expected, VerificationService.FileNameFor(serial, "pdf"));

    [Fact]
    public void The_extension_is_the_one_asked_for() =>
        Assert.Equal("AIAETAR-QLF-004-2026-00001.png", VerificationService.FileNameFor("QLF-004-2026-00001", "png"));
}
