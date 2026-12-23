using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// The trainers page's copy: kept in the system, published deliberately, and never showing a draft.
public class TrainerProfilesTests
{
    private const string Trainers = "/api/v1/trainers";
    private const string Public = "/api/v1/public/trainers";

    [Fact]
    public async Task Only_published_profiles_reach_the_public_page_and_in_the_order_the_institute_set()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (later, laterBody) = await client.SendAsync(HttpMethod.Post, Trainers,
            new { fullName = "Zzz Later In The Page", title = "Trainer", displayOrder = 50, isPublished = true }, ceo);
        var (draft, draftBody) = await client.SendAsync(HttpMethod.Post, Trainers,
            new { fullName = "Aaa Still A Draft", title = "Trainer", displayOrder = 10, isPublished = false }, ceo);

        later.Should().Be(HttpStatusCode.Created);
        draft.Should().Be(HttpStatusCode.Created);

        var (publicStatus, publicBody) = await client.SendAsync(HttpMethod.Get, Public);
        publicStatus.Should().Be(HttpStatusCode.OK);
        var names = publicBody["data"]!.AsArray().Select(x => x!["fullName"]!.GetValue<string>()).ToList();
        names.Should().Contain("Zzz Later In The Page");
        names.Should().NotContain("Aaa Still A Draft", "a draft is not published copy");

        // Publishing is its own action, and the order is the one that was set, not the alphabet.
        var id = draftBody["data"]!["id"]!.GetValue<string>();
        var (published, _) = await client.SendAsync(HttpMethod.Put, $"{Trainers}/{id}/published", new { isPublished = true }, ceo);
        published.Should().Be(HttpStatusCode.OK);

        var (_, after) = await client.SendAsync(HttpMethod.Get, Public);
        var ordered = after["data"]!.AsArray().Select(x => x!["fullName"]!.GetValue<string>()).ToList();
        ordered.Should().Contain("Aaa Still A Draft");
        ordered.IndexOf("Aaa Still A Draft").Should().BeLessThan(ordered.IndexOf("Zzz Later In The Page"),
            "display order decides the page, not the name");
    }

    [Fact]
    public async Task A_drafts_photo_is_not_public_and_becomes_public_when_the_profile_is_published()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (_, draftBody) = await client.SendAsync(HttpMethod.Post, Trainers,
            new { fullName = "Photo Draft", title = "Trainer", displayOrder = 1, isPublished = false }, ceo);
        var id = draftBody["data"]!["id"]!.GetValue<string>();

        var (uploaded, uploadBody) = await client.SendFormAsync($"{Trainers}/{id}/photo",
            new Dictionary<string, string>(), SampleFiles.Png, "photo.png", ceo);
        uploaded.Should().Be(HttpStatusCode.OK);
        uploadBody["data"]!["photoUrl"]!.GetValue<string>().Should().NotBeNullOrEmpty();

        var (draftPhoto, _) = await client.SendAsync(HttpMethod.Get, $"{Public}/{id}/photo");
        draftPhoto.Should().Be(HttpStatusCode.NotFound, "a photo follows the profile that carries it");

        await client.SendAsync(HttpMethod.Put, $"{Trainers}/{id}/published", new { isPublished = true }, ceo);

        var raw = await client.GetRawAsync($"{Public}/{id}/photo");
        raw.StatusCode.Should().Be(HttpStatusCode.OK);
        raw.Content.Headers.ContentType!.MediaType.Should().Be("image/png");
        (await raw.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken)).Should().Equal(SampleFiles.Png);
    }

    [Fact]
    public async Task The_trainers_module_is_closed_to_a_role_that_does_not_manage_site_content()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (read, _) = await client.SendAsync(HttpMethod.Get, Trainers, token: education);
        var (write, _) = await client.SendAsync(HttpMethod.Post, Trainers, new { fullName = "Not Allowed" }, education);

        read.Should().Be(HttpStatusCode.Forbidden);
        write.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task A_profile_needs_a_name()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (status, _) = await client.SendAsync(HttpMethod.Post, Trainers, new { fullName = "", title = "Trainer" }, ceo);

        status.Should().Be(HttpStatusCode.UnprocessableEntity);
    }
}
