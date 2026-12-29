using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// A facility's reports carry its logo and its holding's; both are uploaded from the facility's page.
public class ReportLogoTests
{
    private static readonly Dictionary<string, string> NoFields = [];
    private static readonly string PngUri = $"data:image/png;base64,{Convert.ToBase64String(SampleFiles.Png)}";
    private static readonly byte[] Jpeg = [0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3];
    private static readonly string JpegUri = $"data:image/jpeg;base64,{Convert.ToBase64String(Jpeg)}";

    [Fact]
    public async Task A_facilitys_report_prints_its_logo_and_its_holdings()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (manager, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (quality, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "quality@dev.aiaetar.local");
        var (_, list) = await client.SendAsync(HttpMethod.Get, "/api/v1/assessments?pageSize=50", null, quality);
        var id = list["data"]!["items"]!.AsArray().First(a => a!["status"]!.GetValue<string>() == "Approved")!["id"]!.GetValue<string>();
        var (_, assessment) = await client.SendAsync(HttpMethod.Get, $"/api/v1/assessments/{id}", null, quality);
        var facility = $"/api/v1/facilities/{assessment["data"]!["facilityId"]!.GetValue<string>()}";
        async Task<string> ReportAsync()
        {
            (await client.GetRawAsync($"/api/v1/assessments/{id}/report", quality)).StatusCode.Should().Be(HttpStatusCode.OK);
            return factory.PdfRenderer.LastHtml!;
        }

        (await ReportAsync()).Should().NotContain(PngUri).And.Contain("@page");

        var (_, holding) = await client.SendAsync(HttpMethod.Post, "/api/v1/holdings", new { name = "Report Logo Holding" }, manager);
        var holdingId = holding["data"]!["id"]!.GetValue<string>();
        var (_, details) = await client.SendAsync(HttpMethod.Get, facility, null, manager);
        var body = details["data"]!.DeepClone();
        body["holdingId"] = holdingId;
        (await client.SendAsync(HttpMethod.Put, facility, body, manager)).Status.Should().Be(HttpStatusCode.OK);
        (await client.SendFormAsync($"{facility}/logo", NoFields, SampleFiles.Png, "logo.png", manager)).Status.Should().Be(HttpStatusCode.OK);
        var (status, saved) = await client.SendFormAsync($"/api/v1/holdings/{holdingId}/logo", NoFields, Jpeg, "holding.jpg", manager);

        status.Should().Be(HttpStatusCode.OK);
        var html = await ReportAsync();
        html.IndexOf(PngUri, StringComparison.Ordinal).Should().BePositive().And.BeLessThan(html.IndexOf(JpegUri, StringComparison.Ordinal), "the facility comes first");

        // Editing the facility's details keeps its logo, and the staff who manage it can open the picture.
        (await client.SendAsync(HttpMethod.Put, facility, body, manager)).Status.Should().Be(HttpStatusCode.OK);
        (await ReportAsync()).Should().Contain(PngUri);
        (await client.GetRawAsync($"/api/v1/files/{saved["data"]!["logoFileId"]!.GetValue<string>()}", manager)).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task A_logo_must_be_an_image_from_someone_who_manages_facilities()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (manager, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (quality, _) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "quality@dev.aiaetar.local");
        var (_, list) = await client.SendAsync(HttpMethod.Get, "/api/v1/facilities", null, manager);
        var logo = $"/api/v1/facilities/{list["data"]!["items"]![0]!["id"]!.GetValue<string>()}/logo";

        var (pdf, body) = await client.SendFormAsync(logo, NoFields, SampleFiles.Pdf, "logo.pdf", manager);
        pdf.Should().Be(HttpStatusCode.UnsupportedMediaType);
        body.ErrorCode().Should().Be("Files.ImageOnly");
        (await client.SendFormAsync(logo, NoFields, SampleFiles.NotAnImage, "logo.png", manager)).Status.Should().Be(HttpStatusCode.UnsupportedMediaType);
        (await client.SendFormAsync(logo, NoFields, SampleFiles.Png, "logo.png", quality)).Status.Should().Be(HttpStatusCode.Forbidden);
        (await client.SendFormAsync($"/api/v1/holdings/{Guid.NewGuid()}/logo", NoFields, SampleFiles.Png, "logo.png", manager)).Status.Should().Be(HttpStatusCode.NotFound);
    }
}
