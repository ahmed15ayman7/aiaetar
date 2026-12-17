using Microsoft.Extensions.DependencyInjection;
using System.Text;

using Aiaetar.Services.Helper;
using Aiaetar.Services.Services.FileService;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class HardeningTests
{
    [Theory]
    [InlineData("<p>ok</p><script>alert(1)</script>", "<p>ok</p>")]
    [InlineData("<img src=x onerror=alert(1)>", "<img src=\"x\">")]
    [InlineData("<a href=\"javascript:alert(1)\">x</a>", "<a rel=\"noopener noreferrer nofollow\" target=\"_blank\">x</a>")]
    [InlineData("<p style=\"position:fixed\">x</p>", "<p>x</p>")]
    public void Article_html_is_cleaned_to_the_allow_list(string input, string expected) =>
        ArticleHtml.Clean(input).Should().Be(expected);

    [Fact]
    public void Article_html_keeps_headings_and_https_links()
    {
        var cleaned = ArticleHtml.Clean("<h2>T</h2><a href=\"https://aiaetar.com\">a</a>");
        cleaned.Should().Contain("<h2>T</h2>").And.Contain("href=\"https://aiaetar.com\"");
    }

    [Fact]
    public async Task An_unused_public_upload_is_removed_after_a_day_and_not_before()
    {
        await using var factory = new ApiFactory();
        factory.CreateClient();
        var start = DateTimeOffset.UtcNow;
        factory.Clock.Now = start;
        await using var scope = factory.Services.CreateAsyncScope();
        var files = scope.ServiceProvider.GetRequiredService<IFileService>();
        await using var content = new MemoryStream(Encoding.ASCII.GetBytes("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n"));
        var uploaded = await files.UploadDocumentAsync(content, "paper.pdf", Guid.Empty);
        uploaded.Success.Should().BeTrue();

        (await files.CleanupOrphanSubmissionUploadsAsync(50)).Should().Be(0);
        factory.Clock.Now = start.AddHours(25);
        (await files.CleanupOrphanSubmissionUploadsAsync(50)).Should().Be(1);
        (await files.OpenTrustedAsync(uploaded.Data!.Id)).Should().BeNull();
    }
}
