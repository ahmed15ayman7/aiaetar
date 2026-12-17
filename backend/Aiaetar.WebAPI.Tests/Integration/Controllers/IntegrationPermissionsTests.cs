using System.Net;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// Who may touch integrations: reading needs integrations.view, changing needs integrations.manage, and manage is
// sensitive and 2FA-gated, so a password-only session cannot create a key even when the account holds the permission.
public class IntegrationPermissionsTests
{
    private const string Clients = "/api/v1/integrations/clients";

    [Fact]
    public async Task Reading_needs_integrations_view_and_managing_needs_a_two_factor_session()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        // A staff member with neither permission cannot even list the parties.
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (beforeRead, _) = await client.SendAsync(HttpMethod.Get, Clients, token: education);
        beforeRead.Should().Be(HttpStatusCode.Forbidden);

        // The CEO grants both codes to that account.
        var (_, me) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: education);
        var userId = me["data"]!["id"]!.GetValue<string>();
        var (granted, _) = await client.SendAsync(HttpMethod.Put, $"/api/v1/users/{userId}/permissions",
            new { grants = new[] { "integrations.view", "integrations.manage" }, denials = Array.Empty<string>() }, ceo);
        granted.Should().Be(HttpStatusCode.OK);

        // With the codes, reading works straight away on a password-only session...
        var (afterRead, _) = await client.SendAsync(HttpMethod.Get, Clients, token: education);
        afterRead.Should().Be(HttpStatusCode.OK);

        // ...but managing does not: integrations.manage is sensitive and needs a session that passed 2FA.
        var (manage, body) = await client.SendAsync(HttpMethod.Post, Clients,
            new { name = "Red Sea Hotel", nameAr = "فندق البحر الأحمر" }, education);
        manage.Should().Be(HttpStatusCode.Forbidden);
        body.ErrorCode().Should().Be("Auth.TwoFactorRequiredForAction");

        // The CEO, whose session did pass 2FA, manages the same thing without trouble.
        var (ceoManage, _) = await client.SendAsync(HttpMethod.Post, Clients,
            new { name = "Red Sea Hotel", nameAr = "فندق البحر الأحمر" }, ceo);
        ceoManage.Should().Be(HttpStatusCode.Created);
    }
}
