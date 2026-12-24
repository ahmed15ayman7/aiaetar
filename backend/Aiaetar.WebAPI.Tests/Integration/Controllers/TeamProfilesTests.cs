using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// The about page's leadership block: kept in the system, published deliberately, and never showing a draft.
public class TeamProfilesTests
{
    private const string Team = "/api/v1/team";
    private const string Public = "/api/v1/public/team";

    [Fact]
    public async Task Only_published_entries_reach_the_public_block_and_in_the_order_the_institute_set()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (later, _) = await client.SendAsync(HttpMethod.Post, Team,
            new { fullName = "Zzz Later In The Block", title = "Adviser", displayOrder = 50, isPublished = true }, ceo);
        var (draft, draftBody) = await client.SendAsync(HttpMethod.Post, Team,
            new { fullName = "Aaa Still A Draft", title = "Adviser", displayOrder = 10, isPublished = false }, ceo);

        later.Should().Be(HttpStatusCode.Created);
        draft.Should().Be(HttpStatusCode.Created);

        var (publicStatus, publicBody) = await client.SendAsync(HttpMethod.Get, Public);
        publicStatus.Should().Be(HttpStatusCode.OK);
        var names = publicBody["data"]!.AsArray().Select(x => x!["fullName"]!.GetValue<string>()).ToList();
        names.Should().Contain("Zzz Later In The Block");
        names.Should().NotContain("Aaa Still A Draft", "a draft is not published copy");

        var id = draftBody["data"]!["id"]!.GetValue<string>();
        var (published, _) = await client.SendAsync(HttpMethod.Put, $"{Team}/{id}/published", new { isPublished = true }, ceo);
        published.Should().Be(HttpStatusCode.OK);

        var (_, after) = await client.SendAsync(HttpMethod.Get, Public);
        var ordered = after["data"]!.AsArray().Select(x => x!["fullName"]!.GetValue<string>()).ToList();
        ordered.IndexOf("Aaa Still A Draft").Should().BeLessThan(ordered.IndexOf("Zzz Later In The Block"),
            "display order decides the block, not the name");
    }

    [Fact]
    public async Task An_entry_without_a_photo_is_normal_and_its_photo_follows_publication()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (_, created) = await client.SendAsync(HttpMethod.Post, Team,
            new { fullName = "No Photo Yet", title = "Adviser", displayOrder = 1, isPublished = true }, ceo);
        var id = created["data"]!["id"]!.GetValue<string>();

        // Published with no photo: the entry is served and says so, rather than being hidden or failing.
        var (_, block) = await client.SendAsync(HttpMethod.Get, Public);
        var entry = block["data"]!.AsArray().First(x => x!["id"]!.GetValue<string>() == id);
        entry["photoUrl"].Should().BeNull();

        var (missing, _) = await client.SendAsync(HttpMethod.Get, $"{Public}/{id}/photo");
        missing.Should().Be(HttpStatusCode.NotFound);

        var (uploaded, _) = await client.SendFormAsync($"{Team}/{id}/photo",
            new Dictionary<string, string>(), SampleFiles.Png, "photo.png", ceo);
        uploaded.Should().Be(HttpStatusCode.OK);

        var raw = await client.GetRawAsync($"{Public}/{id}/photo");
        raw.StatusCode.Should().Be(HttpStatusCode.OK);
        raw.Content.Headers.ContentType!.MediaType.Should().Be("image/png");

        // Unpublishing takes the photo out of the public reach with it.
        await client.SendAsync(HttpMethod.Put, $"{Team}/{id}/published", new { isPublished = false }, ceo);
        var (afterUnpublish, _) = await client.SendAsync(HttpMethod.Get, $"{Public}/{id}/photo");
        afterUnpublish.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task The_block_is_closed_to_a_role_that_does_not_manage_site_content()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (read, _) = await client.SendAsync(HttpMethod.Get, Team, token: education);
        var (write, _) = await client.SendAsync(HttpMethod.Post, Team, new { fullName = "Not Allowed" }, education);

        read.Should().Be(HttpStatusCode.Forbidden);
        write.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task An_entry_needs_a_name()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (status, _) = await client.SendAsync(HttpMethod.Post, Team, new { fullName = "", title = "Adviser" }, ceo);

        status.Should().Be(HttpStatusCode.UnprocessableEntity);
    }
}
