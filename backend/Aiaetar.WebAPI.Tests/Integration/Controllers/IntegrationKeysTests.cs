using System.Net;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using Aiaetar.Data.Contexts;
using Aiaetar.Services.Services.IntegrationService;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// The partner keys: made once, shown once, stored as a hash, and dead the moment they are revoked.
public class IntegrationKeysTests
{
    private const string Clients = "/api/v1/integrations/clients";
    private const string Partner = "/api/v1/partner";

    private static object Party(string name = "Red Sea Hotel") => new
    {
        name,
        nameAr = "فندق البحر الأحمر",
        contactEmail = "it@redsea.example",
    };

    private static async Task<(string ClientId, string Key)> CreateKeyAsync(HttpClient client, string token, string[] scopes, string party = "Red Sea Hotel")
    {
        var (created, body) = await client.SendAsync(HttpMethod.Post, Clients, Party(party), token: token);
        created.Should().Be(HttpStatusCode.Created);
        var clientId = body["data"]!["id"]!.GetValue<string>();

        var (keyStatus, keyBody) = await client.SendAsync(HttpMethod.Post, $"{Clients}/{clientId}/keys",
            new { label = "Booking system", scopes }, token: token);
        keyStatus.Should().Be(HttpStatusCode.Created);
        return (clientId, keyBody["data"]!["key"]!.GetValue<string>());
    }

    [Fact]
    public async Task A_party_gets_a_key_once_and_the_database_keeps_only_its_prefix_and_hash()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (clientId, key) = await CreateKeyAsync(client, ceo, ["verification.read"]);

        key.Should().MatchRegex("^aia_[A-Z2-9]{12}_[A-Z2-9]{52}$");

        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
        var row = await db.ApiKeys.SingleAsync(x => x.ApiClientId == Guid.Parse(clientId));

        row.Prefix.Should().Be(key[4..16], "the prefix is what the screen shows and what a key is looked up by");
        row.SecretHash.Should().Be(ApiKeyFormat.Hash(key));
        row.SecretHash.Should().NotContain(key[17..], "the secret itself is never stored");
        row.Scopes.Should().Equal("verification.read");

        // Asking for the keys again shows the prefix and never the key.
        var (listStatus, list) = await client.SendAsync(HttpMethod.Get, $"{Clients}/{clientId}/keys", token: ceo);
        listStatus.Should().Be(HttpStatusCode.OK);
        var shown = list["data"]![0]!;
        shown["prefix"]!.GetValue<string>().Should().Be(row.Prefix);
        shown["key"].Should().BeNull("the key is only ever in the answer that created it");
    }

    [Fact]
    public async Task A_key_authenticates_a_partner_call_and_a_revoked_key_stops_working_on_the_next_one()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (clientId, key) = await CreateKeyAsync(client, ceo, ["verification.read"]);

        var (live, me) = await client.SendAsync(HttpMethod.Get, $"{Partner}/me", token: key);
        live.Should().Be(HttpStatusCode.OK);
        me["data"]!["scopes"]!.AsArray().Select(x => x!.GetValue<string>()).Should().Contain("verification.read");

        var (revokedStatus, _) = await client.SendAsync(HttpMethod.Post, $"{Clients}/{clientId}/keys/{await KeyIdAsync(factory, clientId)}/revoke", new { }, token: ceo);
        revokedStatus.Should().Be(HttpStatusCode.OK);

        var (afterRevoke, _) = await client.SendAsync(HttpMethod.Get, $"{Partner}/me", token: key);
        afterRevoke.Should().Be(HttpStatusCode.Unauthorized);

        // A key that was never issued is refused the same way, and so is a tampered one.
        var (unknown, _) = await client.SendAsync(HttpMethod.Get, $"{Partner}/me", token: "aia_AAAAAAAAAAAA_" + new string('A', 52));
        unknown.Should().Be(HttpStatusCode.Unauthorized);
        var (tampered, _) = await client.SendAsync(HttpMethod.Get, $"{Partner}/me", token: key[..^1] + (key[^1] == 'A' ? 'B' : 'A'));
        tampered.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task A_key_without_the_scope_is_refused_before_anything_is_read()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, key) = await CreateKeyAsync(client, ceo, ["programs.read"], "Hurghada Diving Centre");

        var (status, body) = await client.SendAsync(HttpMethod.Get, $"{Partner}/verify/ABC1234567", token: key);
        status.Should().Be(HttpStatusCode.Forbidden);
        body["errorCode"]!.GetValue<string>().Should().Be("Auth.Forbidden");
    }

    [Fact]
    public async Task A_staff_token_cannot_reach_the_partner_api_and_a_key_cannot_reach_the_admin_api()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, key) = await CreateKeyAsync(client, ceo, ["verification.read"]);

        var (staffAtPartner, _) = await client.SendAsync(HttpMethod.Get, $"{Partner}/me", token: ceo);
        staffAtPartner.Should().Be(HttpStatusCode.Unauthorized, "the partner scheme does not accept a staff token");

        var (keyAtAdmin, _) = await client.SendAsync(HttpMethod.Get, Clients, token: key);
        keyAtAdmin.Should().Be(HttpStatusCode.Unauthorized, "a key carries no staff permission");
    }

    [Fact]
    public async Task A_partner_reads_a_certificate_by_serial_and_the_catalogue_with_the_right_scopes()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, key) = await CreateKeyAsync(client, ceo, ["certificates.read", "programs.read"], "Hurghada Diving Centre");

        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
        var serial = await db.Certificates.Where(x => x.Serial != null).Select(x => x.Serial!).FirstAsync();

        var (certStatus, cert) = await client.SendAsync(HttpMethod.Get, $"{Partner}/certificates/{serial}", token: key);
        certStatus.Should().Be(HttpStatusCode.OK);
        cert["data"]!["serial"]!.GetValue<string>().Should().Be(serial);
        cert["data"]!["status"]!.GetValue<string>().Should().NotBeNullOrEmpty();
        cert["data"]!["type"]!.GetValue<string>().Should().NotBeNullOrEmpty();
        cert.ToJsonString().Should().NotContain("holder", "a partner lookup never carries the holder's identity");

        var (progStatus, programs) = await client.SendAsync(HttpMethod.Get, $"{Partner}/programs", token: key);
        progStatus.Should().Be(HttpStatusCode.OK);
        programs["data"]!.AsArray().Count.Should().BeGreaterThan(0);

        var (unknown, _) = await client.SendAsync(HttpMethod.Get, $"{Partner}/certificates/TRN-999-2026-99999", token: key);
        unknown.Should().Be(HttpStatusCode.NotFound);

        // The scope is per endpoint: a key holding only programs.read is refused the certificate lookup.
        var (_, readOnly) = await CreateKeyAsync(client, ceo, ["programs.read"], "Another Party");
        var (forbidden, _) = await client.SendAsync(HttpMethod.Get, $"{Partner}/certificates/{serial}", token: readOnly);
        forbidden.Should().Be(HttpStatusCode.Forbidden);
    }

    private static async Task<string> KeyIdAsync(ApiFactory factory, string clientId)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
        var row = await db.ApiKeys.SingleAsync(x => x.ApiClientId == Guid.Parse(clientId));
        return row.Id.ToString();
    }
}
