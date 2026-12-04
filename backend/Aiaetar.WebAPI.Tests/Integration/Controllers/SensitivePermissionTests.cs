using System.Net;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// The system administrator manages users but must not hand out, take away, or switch off sensitive access.
public class SensitivePermissionTests
{
    [Fact]
    public async Task System_administrator_cannot_touch_sensitive_access()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var it = await SignInItWithTwoFactorAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, list) = await client.SendAsync(HttpMethod.Get, "/api/v1/users?role=education_manager&isActive=true&pageSize=1", token: ceo);
        var educationId = list["data"]!["items"]![0]!["id"]!.GetValue<string>();
        var (_, me) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: ceo);
        var ceoId = me["data"]!["id"]!.GetValue<string>();

        var (grant, grantBody) = await client.SendAsync(HttpMethod.Put, $"/api/v1/users/{educationId}/permissions",
            new { grants = new[] { "reports.export" }, denials = Array.Empty<string>() }, it);
        var (promote, _) = await client.SendAsync(HttpMethod.Put, $"/api/v1/users/{educationId}",
            new { fullName = "Head of Education", role = "ceo", preferredLanguage = "ar", isActive = true }, it);
        var (deactivateCeo, _) = await client.SendAsync(HttpMethod.Put, $"/api/v1/users/{ceoId}",
            new { fullName = "Dr. Farhat", fullNameAr = "د. فرحات", role = "ceo", preferredLanguage = "ar", isActive = false }, it);
        var (normal, _) = await client.SendAsync(HttpMethod.Put, $"/api/v1/users/{educationId}/permissions",
            new { grants = new[] { "quality.manage" }, denials = Array.Empty<string>() }, it);

        grant.Should().Be(HttpStatusCode.Forbidden);
        grantBody.ErrorCode().Should().Be("Users.SensitiveGrantForbidden");
        promote.Should().Be(HttpStatusCode.Forbidden);
        deactivateCeo.Should().Be(HttpStatusCode.Forbidden);
        normal.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task System_administrator_cannot_deny_the_ceo_ordinary_permissions()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var it = await SignInItWithTwoFactorAsync(client);
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, me) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: ceo);
        var ceoId = me["data"]!["id"]!.GetValue<string>();

        // users.manage is not sensitive itself, but denying it to the CEO would lock the CEO out of user administration.
        var (deny, body) = await client.SendAsync(HttpMethod.Put, $"/api/v1/users/{ceoId}/permissions",
            new { grants = Array.Empty<string>(), denials = new[] { "users.manage", "settings.manage" } }, it);
        var (stillManages, _) = await client.SendAsync(HttpMethod.Get, "/api/v1/users", token: ceo);

        deny.Should().Be(HttpStatusCode.Forbidden);
        body.ErrorCode().Should().Be("Users.SensitiveGrantForbidden");
        stillManages.Should().Be(HttpStatusCode.OK);
    }

    private static async Task<string> SignInItWithTwoFactorAsync(HttpClient client)
    {
        var (access, _) = await client.LoginAsync("it@dev.aiaetar.local");
        var (_, setup) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/2fa/setup", token: access);
        var (_, enabled) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/2fa/enable",
            new { code = Totp.Now(setup["data"]!["sharedKey"]!.GetValue<string>()) }, access);
        return enabled["data"]!["tokens"]!["accessToken"]!.GetValue<string>();
    }
}
