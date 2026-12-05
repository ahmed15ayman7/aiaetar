using System.Net;

using Aiaetar.WebAPI.Helpers;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// Each test gets its own factory and database, so tests never depend on each other's sign-ins.
public class AuthControllerTests
{
    private const string Login = "/api/v1/auth/login";

    [Fact]
    public async Task Wrong_password_and_unknown_email_get_the_same_answer()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (wrongStatus, wrong) = await client.SendAsync(HttpMethod.Post, Login, new { email = "editor@dev.aiaetar.local", password = "not-the-password" });
        var (unknownStatus, unknown) = await client.SendAsync(HttpMethod.Post, Login, new { email = "nobody@dev.aiaetar.local", password = "not-the-password" });

        wrongStatus.Should().Be(HttpStatusCode.Unauthorized);
        unknownStatus.Should().Be(HttpStatusCode.Unauthorized);
        wrong.ErrorCode().Should().Be("Auth.InvalidCredentials");
        unknown.ErrorCode().Should().Be("Auth.InvalidCredentials");
    }

    [Fact]
    public async Task Five_wrong_passwords_lock_the_account()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        for (var i = 0; i < 5; i++)
            await client.SendAsync(HttpMethod.Post, Login, new { email = "editor@dev.aiaetar.local", password = "not-the-password" });
        var (status, body) = await client.SendAsync(HttpMethod.Post, Login, new { email = "editor@dev.aiaetar.local", password = ApiClient.Password });

        status.Should().Be((HttpStatusCode)423);
        body.ErrorCode().Should().Be("Auth.LockedOut");
    }

    [Fact]
    public async Task Wrong_two_factor_codes_add_up_to_a_lockout_across_fresh_challenges()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        // Signing in again with the known password must not clear the count of wrong codes.
        for (var round = 0; round < 2; round++)
        {
            var (_, login) = await client.SendAsync(HttpMethod.Post, Login, new { email = "ceo@dev.aiaetar.local", password = ApiClient.Password });
            var challenge = login["data"]?["challengeToken"]?.GetValue<string>();
            if (challenge is null)
                break;
            for (var i = 0; i < 3; i++)
                await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/2fa", new { challengeToken = challenge, code = "000000" });
        }
        var (status, body) = await client.SendAsync(HttpMethod.Post, Login, new { email = "ceo@dev.aiaetar.local", password = ApiClient.Password });

        status.Should().Be((HttpStatusCode)423);
        body.ErrorCode().Should().Be("Auth.LockedOut");
    }

    [Fact]
    public async Task Two_factor_account_gets_a_challenge_and_a_challenge_works_once()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (_, login) = await client.SendAsync(HttpMethod.Post, Login, new { email = "ceo@dev.aiaetar.local", password = ApiClient.Password });
        login["data"]!["status"]!.GetValue<string>().Should().Be("TwoFactorRequired");
        login["data"]!["tokens"].Should().BeNull();

        var challenge = login["data"]!["challengeToken"]!.GetValue<string>();
        var code = Totp.Now(MockDataSeeder.DevAuthenticatorKey);
        var (first, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/2fa", new { challengeToken = challenge, code });
        var (second, again) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/2fa", new { challengeToken = challenge, code });

        first.Should().Be(HttpStatusCode.OK);
        second.Should().Be(HttpStatusCode.Unauthorized);
        again.ErrorCode().Should().Be("Auth.ChallengeExpired");
    }

    [Fact]
    public async Task A_refresh_token_used_twice_ends_the_whole_session()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (_, refresh) = await client.LoginAsync("editor@dev.aiaetar.local");

        var (rotated, body) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/refresh", new { refreshToken = refresh });
        var newRefresh = body["data"]!["refreshToken"]!.GetValue<string>();
        var (reused, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/refresh", new { refreshToken = refresh });
        var (afterReuse, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/refresh", new { refreshToken = newRefresh });

        rotated.Should().Be(HttpStatusCode.OK);
        reused.Should().Be(HttpStatusCode.Unauthorized);
        afterReuse.Should().Be(HttpStatusCode.Unauthorized, "a reused token means it was copied, so the newer one dies too");
    }

    [Fact]
    public async Task Password_only_session_cannot_use_a_permission_that_needs_two_factor_until_enrolled()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (_, login) = await client.SendAsync(HttpMethod.Post, Login, new { email = "it@dev.aiaetar.local", password = ApiClient.Password });
        login["data"]!["twoFactorSetupRequired"]!.GetValue<bool>().Should().BeTrue();
        var access = login["data"]!["tokens"]!["accessToken"]!.GetValue<string>();

        var (blocked, blockedBody) = await client.SendAsync(HttpMethod.Get, "/api/v1/users", token: access);
        var (_, setup) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/2fa/setup", token: access);
        var key = setup["data"]!["sharedKey"]!.GetValue<string>();
        var (enabled, enabledBody) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/2fa/enable", new { code = Totp.Now(key) }, access);
        var mfaAccess = enabledBody["data"]!["tokens"]!["accessToken"]!.GetValue<string>();
        var (allowed, _) = await client.SendAsync(HttpMethod.Get, "/api/v1/users", token: mfaAccess);

        blocked.Should().Be(HttpStatusCode.Forbidden);
        blockedBody.ErrorCode().Should().Be("Auth.TwoFactorRequiredForAction");
        enabled.Should().Be(HttpStatusCode.OK);
        enabledBody["data"]!["recoveryCodes"]!.AsArray().Should().HaveCount(10);
        allowed.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task An_authenticator_code_works_only_once()
    {
        await using var factory = new ApiFactory { SingleUseAuthenticatorCodes = true };
        var client = factory.CreateClient();
        var code = Totp.Now(MockDataSeeder.DevAuthenticatorKey);

        async Task<(HttpStatusCode, string)> SignInWithAsync(string twoFactorCode)
        {
            var (_, login) = await client.SendAsync(HttpMethod.Post, Login, new { email = "ceo@dev.aiaetar.local", password = ApiClient.Password });
            var (status, body) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/2fa",
                new { challengeToken = login["data"]!["challengeToken"]!.GetValue<string>(), code = twoFactorCode });
            return (status, body.ErrorCode());
        }

        (await SignInWithAsync(code)).Item1.Should().Be(HttpStatusCode.OK);
        (await SignInWithAsync(code)).Should().Be((HttpStatusCode.Unauthorized, "Auth.InvalidTwoFactorCode"));
    }

    [Fact]
    public async Task Recovery_codes_are_stored_hashed_and_each_works_once()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("it@dev.aiaetar.local");
        var (_, setup) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/2fa/setup", token: access);
        var (_, enabled) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/2fa/enable",
            new { code = Totp.Now(setup["data"]!["sharedKey"]!.GetValue<string>()) }, access);
        var recoveryCode = enabled["data"]!["recoveryCodes"]![0]!.GetValue<string>();

        async Task<HttpStatusCode> SignInWithAsync(string code)
        {
            var (_, login) = await client.SendAsync(HttpMethod.Post, Login, new { email = "it@dev.aiaetar.local", password = ApiClient.Password });
            return (await client.SendAsync(HttpMethod.Post, "/api/v1/auth/login/2fa",
                new { challengeToken = login["data"]!["challengeToken"]!.GetValue<string>(), recoveryCode = code })).Status;
        }

        factory.ReadRaw("SELECT Value FROM AspNetUserTokens WHERE Name = 'RecoveryCodes'").Should().NotContain(recoveryCode);
        (await SignInWithAsync(recoveryCode)).Should().Be(HttpStatusCode.OK);
        (await SignInWithAsync(recoveryCode)).Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Guessing_codes_to_regenerate_recovery_codes_locks_the_account()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginCeoAsync();

        for (var i = 0; i < 5; i++)
            await client.SendAsync(HttpMethod.Post, "/api/v1/auth/2fa/recovery-codes", new { code = "000000" }, access);
        var (status, body) = await client.SendAsync(HttpMethod.Post, Login, new { email = "ceo@dev.aiaetar.local", password = ApiClient.Password });

        status.Should().Be((HttpStatusCode)423);
        body.ErrorCode().Should().Be("Auth.LockedOut");
    }

    [Fact]
    public async Task Mandatory_two_factor_cannot_be_switched_off()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginCeoAsync();

        var (status, body) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/2fa/disable",
            new { code = Totp.Now(MockDataSeeder.DevAuthenticatorKey) }, access);

        status.Should().Be(HttpStatusCode.Forbidden);
        body.ErrorCode().Should().Be("Auth.TwoFactorMandatory");
    }

    [Fact]
    public async Task Signing_out_everywhere_else_keeps_only_the_current_session()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (_, otherRefresh) = await client.LoginAsync("education@dev.aiaetar.local");
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        await client.SendAsync(HttpMethod.Delete, "/api/v1/auth/sessions", token: access);
        var (_, sessions) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/sessions", token: access);
        var (otherRefreshStatus, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/refresh", new { refreshToken = otherRefresh });

        sessions["data"]!.AsArray().Should().ContainSingle().Which!["isCurrent"]!.GetValue<bool>().Should().BeTrue();
        otherRefreshStatus.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Me_answers_in_the_requested_language()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");
        client.DefaultRequestHeaders.AcceptLanguage.ParseAdd("ar");

        var (_, me) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: access);

        me["data"]!["fullName"]!.GetValue<string>().Should().Be("مدير قطاع التعليم");
        me["data"]!["roleDisplayName"]!.GetValue<string>().Should().Be("مدير قطاع التعليم والتأهيل");
    }

    [Fact]
    public async Task An_access_token_stops_working_as_soon_as_its_session_is_signed_out()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (other, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (before, _) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: other);
        await client.SendAsync(HttpMethod.Delete, "/api/v1/auth/sessions", token: access);
        var (after, body) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: other);
        var (current, _) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: access);

        before.Should().Be(HttpStatusCode.OK);
        after.Should().Be(HttpStatusCode.Unauthorized, "the token is still unexpired, but its session is gone");
        body.ErrorCode().Should().NotBeNullOrEmpty();
        current.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Turning_two_factor_off_signs_out_every_other_session()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (other, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (access, key) = await CertificateLifecycleTests.SignInWithTwoFactorAsync(client, "education@dev.aiaetar.local");

        var (disabled, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/auth/2fa/disable", new { code = Totp.Now(key) }, access);
        var (otherAfter, _) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: other);
        var (currentAfter, _) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: access);

        disabled.Should().Be(HttpStatusCode.OK);
        otherAfter.Should().Be(HttpStatusCode.Unauthorized);
        currentAfter.Should().Be(HttpStatusCode.OK);
    }
}
