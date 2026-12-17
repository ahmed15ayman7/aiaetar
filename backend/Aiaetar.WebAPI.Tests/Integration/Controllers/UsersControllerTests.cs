using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class UsersControllerTests
{
    private const string Users = "/api/v1/users";

    [Fact]
    public async Task Without_users_manage_the_list_is_forbidden()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("editor@dev.aiaetar.local");

        var (status, body) = await client.SendAsync(HttpMethod.Get, Users, token: access);

        status.Should().Be(HttpStatusCode.Forbidden);
        body.ErrorCode().Should().Be("Auth.Forbidden");
    }

    [Fact]
    public async Task The_list_pages_and_filters()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginCeoAsync();

        var (_, page) = await client.SendAsync(HttpMethod.Get, $"{Users}?pageIndex=2&pageSize=10", token: access);
        var (_, filtered) = await client.SendAsync(HttpMethod.Get, $"{Users}?role=it_admin", token: access);

        // Every account MockDataSeeder.SeedUsersAsync creates: 11 named (the role templates and the edge cases), 18
        // to page through, and the two states the users screen needs (a pending invitation and one that holds
        // nothing). The number is the seeded population, so it moves with the seeder.
        page["data"]!["totalItems"]!.GetValue<int>().Should().Be(31);
        page["data"]!["items"]!.AsArray().Should().HaveCount(10);
        filtered["data"]!["totalItems"]!.GetValue<int>().Should().Be(1);
    }

    [Fact]
    public async Task Ceo_grants_a_sensitive_permission_and_it_takes_effect()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginCeoAsync();
        var id = await IdOfAsync(client, access, "education_manager");

        var (status, body) = await client.SendAsync(HttpMethod.Put, $"{Users}/{id}/permissions",
            new { grants = new[] { "reports.export" }, denials = Array.Empty<string>() }, access);

        status.Should().Be(HttpStatusCode.OK);
        body["data"]!["effectivePermissions"]!.AsArray().Select(p => p!.GetValue<string>()).Should().Contain("reports.export");
    }

    [Fact]
    public async Task A_role_change_takes_effect_on_the_next_read_without_a_cache_delete()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");

        // This read caches the editor's permission set, the way a deploy finds it.
        var (_, before) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: editor);
        var id = before["data"]!["id"]!.GetValue<string>();
        Permissions(before).Should().NotContain("users.manage");

        var (updated, _) = await client.SendAsync(HttpMethod.Put, $"{Users}/{id}",
            new { fullName = "Editor One", fullNameAr = "محرر أول", role = "it_admin", preferredLanguage = "ar", isActive = true }, ceo);
        updated.Should().Be(HttpStatusCode.OK);

        // The next read is the new role's, with nothing deleted by hand.
        var (_, after) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: editor);
        Permissions(after).Should().Contain("users.manage");
    }

    [Fact]
    public async Task Nobody_changes_their_own_access()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginCeoAsync();
        var (_, me) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: access);
        var myId = me["data"]!["id"]!.GetValue<string>();

        var (status, body) = await client.SendAsync(HttpMethod.Put, $"{Users}/{myId}/permissions",
            new { grants = new[] { "certificates.draft" }, denials = Array.Empty<string>() }, access);

        status.Should().Be(HttpStatusCode.Forbidden);
        body.ErrorCode().Should().Be("Users.CannotEditOwnAccess");
    }

    [Fact]
    public async Task Creating_a_user_validates_and_rejects_duplicates()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginCeoAsync();
        var user = new { email = "new@dev.aiaetar.local", fullName = "New Person", fullNameAr = "شخص جديد", role = "editor", preferredLanguage = "ar", password = "Strong-Password-99" };

        var (weak, weakBody) = await client.SendAsync(HttpMethod.Post, Users, user with { password = "short" }, access);
        var (created, createdBody) = await client.SendAsync(HttpMethod.Post, Users, user, access);
        var (duplicate, duplicateBody) = await client.SendAsync(HttpMethod.Post, Users, user, access);

        weak.Should().Be(HttpStatusCode.UnprocessableEntity);
        weakBody["errors"]!["password"].Should().NotBeNull();
        created.Should().Be(HttpStatusCode.Created);
        createdBody["data"]!["role"]!.GetValue<string>().Should().Be("editor");
        duplicate.Should().Be(HttpStatusCode.Conflict);
        duplicateBody.ErrorCode().Should().Be("Users.EmailExists");
    }

    [Fact]
    public async Task Deactivating_a_user_ends_their_sessions_at_once()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (editorAccess, editorRefresh) = await client.LoginAsync("editor@dev.aiaetar.local");
        var id = await IdOfEmailAsync(client, ceo, "editor@dev.aiaetar.local");

        await client.SendAsync(HttpMethod.Put, $"{Users}/{id}",
            new { fullName = "Mr. Youssef", fullNameAr = "أ. يوسف", role = "editor", preferredLanguage = "ar", isActive = false }, ceo);
        var (refresh, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/refresh", new { refreshToken = editorRefresh });
        var (me, _) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: editorAccess);

        refresh.Should().Be(HttpStatusCode.Unauthorized);
        me.Should().Be(HttpStatusCode.Unauthorized);
    }

    private static IEnumerable<string> Permissions(JsonNode body) =>
        body["data"]!["permissions"]!.AsArray().Select(p => p!.GetValue<string>());

    private static async Task<string> IdOfAsync(HttpClient client, string access, string role)
    {
        var (_, list) = await client.SendAsync(HttpMethod.Get, $"{Users}?role={role}&isActive=true&pageSize=1", token: access);
        return list["data"]!["items"]![0]!["id"]!.GetValue<string>();
    }

    private static async Task<string> IdOfEmailAsync(HttpClient client, string access, string email)
    {
        var (_, list) = await client.SendAsync(HttpMethod.Get, $"{Users}?search={email}", token: access);
        return list["data"]!["items"]!.AsArray().Single(u => u!["email"]!.GetValue<string>() == email)!["id"]!.GetValue<string>();
    }
}
