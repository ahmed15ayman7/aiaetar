using System.Net;
using System.Text.Json.Nodes;

using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

using Aiaetar.Data.Entities;
using Aiaetar.Services.Services.PasskeyService;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// The server's side of passkeys: the options it hands the browser, and the answers it refuses. The full browser
// ceremony (a virtual authenticator) is covered end to end in e2e/tests/admin/passkey.spec.ts.
public class PasskeyTests
{
    [Fact]
    public async Task Sign_in_options_ask_for_user_verification_with_a_fresh_challenge()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (status, first) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/passkey/options", new { });
        var (_, second) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/passkey/options", new { });
        var options = JsonNode.Parse(first["data"]!["options"]!.GetValue<string>())!;

        status.Should().Be(HttpStatusCode.OK);
        first["data"]!["requestId"]!.GetValue<string>().Should().NotBe(second["data"]!["requestId"]!.GetValue<string>());
        options["challenge"]!.GetValue<string>().Should().NotBeNullOrEmpty();
        options["userVerification"]!.GetValue<string>().Should().Be("required");
        options["rpId"]!.GetValue<string>().Should().Be("admin.aiaetar.com");
    }

    [Fact]
    public async Task An_answer_to_an_unknown_request_is_refused()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (status, body) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/passkey",
            new { requestId = "not-a-request", credential = "{}" });

        status.Should().Be(HttpStatusCode.BadRequest);
        body.ErrorCode().Should().Be("Passkeys.Expired");
    }

    [Fact]
    public async Task An_answer_that_is_not_a_credential_is_refused_and_its_request_is_spent()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (_, options) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/passkey/options", new { });
        var requestId = options["data"]!["requestId"]!.GetValue<string>();

        var (forged, forgedBody) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/passkey", new { requestId, credential = "{\"id\":\"AAAA\"}" });
        var (replayed, replayedBody) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/passkey", new { requestId, credential = "{\"id\":\"AAAA\"}" });

        forged.Should().Be(HttpStatusCode.Unauthorized);
        forgedBody.ErrorCode().Should().Be("Passkeys.Refused");
        replayedBody.ErrorCode().Should().Be("Passkeys.Expired");
    }

    [Fact]
    public async Task Adding_a_passkey_asks_for_the_password_and_the_list_starts_empty()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");
        var (_, options) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/passkeys/options", new { }, editor);
        var creation = JsonNode.Parse(options["data"]!["options"]!.GetValue<string>())!;

        var (_, list) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/passkeys", token: editor);
        var (wrong, wrongBody) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/passkeys", new
        {
            requestId = options["data"]!["requestId"]!.GetValue<string>(),
            credential = "{}",
            name = "My phone",
            currentPassword = "not-the-password",
        }, editor);

        creation["user"]!["name"]!.GetValue<string>().Should().Be("editor@dev.aiaetar.local");
        creation["authenticatorSelection"]!["residentKey"]!.GetValue<string>().Should().Be("required");
        list["data"]!.AsArray().Should().BeEmpty();
        wrong.Should().Be(HttpStatusCode.BadRequest);
        wrongBody.ErrorCode().Should().Be("Auth.WrongCurrentPassword");
    }

    [Fact]
    public async Task A_passkey_confirms_one_export_for_its_owner_and_nobody_else()
    {
        const string export = "/api/v1/contact-messages/registrations/export";
        await using var api = new ApiFactory();
        await using var factory = api.WithWebHostBuilder(b => b.ConfigureTestServices(s => s.AddScoped<IPasskeyCeremony, StubCeremony>()));
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");

        async Task<(HttpStatusCode Status, JsonNode Body)> Confirm(string owner, string token)
        {
            var (_, options) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/passkey/options", new { });
            return await client.SendAsync(HttpMethod.Post, "/api/v1/auth/step-up/passkey",
                new { requestId = options["data"]!["requestId"]!.GetValue<string>(), credential = owner }, token);
        }

        var (_, own) = await Confirm("ceo@dev.aiaetar.local", ceo);
        var (someoneElses, someoneElsesBody) = await Confirm("editor@dev.aiaetar.local", ceo);
        var (_, editors) = await Confirm("editor@dev.aiaetar.local", editor);
        var code = own["data"]!["code"]!.GetValue<string>();
        using var first = await client.PostRawAsync(export, new { twoFactorCode = code }, ceo);
        var (again, againBody) = await client.SendAsync(HttpMethod.Post, export, new { twoFactorCode = code }, ceo);
        var (borrowed, _) = await client.SendAsync(HttpMethod.Post, export, new { twoFactorCode = editors["data"]!["code"]!.GetValue<string>() }, ceo);

        first.StatusCode.Should().Be(HttpStatusCode.OK);
        again.Should().Be(HttpStatusCode.BadRequest);
        againBody.ErrorCode().Should().Be("Auth.StepUpFailed");
        borrowed.Should().Be(HttpStatusCode.BadRequest);
        someoneElses.Should().Be(HttpStatusCode.NotFound);
        someoneElsesBody.ErrorCode().Should().Be("Passkeys.NotFound");
    }

    // Stands in for the browser's signature: the "credential" is the email of the passkey's owner.
    private sealed class StubCeremony(UserManager<User> users) : IPasskeyCeremony
    {
        public Task<(string OptionsJson, string State)> BeginRegistrationAsync(User user) => throw new NotSupportedException();
        public Task<(UserPasskeyInfo? Passkey, string? Error)> FinishRegistrationAsync(string credentialJson, string state) => throw new NotSupportedException();
        public Task<(string OptionsJson, string State)> BeginSignInAsync() => Task.FromResult(("{}", "state"));

        public async Task<(User? User, UserPasskeyInfo? Passkey, string? Error)> FinishSignInAsync(string credentialJson, string state)
        {
            var user = await users.FindByEmailAsync(credentialJson);
            return (user, new UserPasskeyInfo(user!.Id.ToByteArray(), [1], DateTimeOffset.UnixEpoch, 0, null, true, false, false, [1], [1]), null);
        }
    }
}
