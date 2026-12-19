using System.Net;

using Aiaetar.Data.Contexts;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// The admin's live/test switch: data written in test stays in the test database, accounts stay real.
public class TestEnvironmentTests
{
    private const string Facilities = "/api/v1/facilities";
    private static readonly Dictionary<string, string> InTest = new() { [DataEnvironment.Header] = DataEnvironment.Test };

    private static object NewFacility() => new { name = "Test-only Academy", nameAr = "أكاديمية للتجربة", email = "test@academy.example" };

    [Fact]
    public async Task A_facility_added_in_test_is_only_seen_in_test()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (created, body) = await client.SendAsync(HttpMethod.Post, Facilities, NewFacility(), access, InTest);
        var id = body["data"]!["id"]!.GetValue<string>();
        var (inTest, _) = await client.SendAsync(HttpMethod.Get, $"{Facilities}/{id}", token: access, headers: InTest);
        var (inLive, _) = await client.SendAsync(HttpMethod.Get, $"{Facilities}/{id}", token: access);

        created.Should().Be(HttpStatusCode.Created);
        inTest.Should().Be(HttpStatusCode.OK);
        inLive.Should().Be(HttpStatusCode.NotFound, "a test record never reaches the real database");
        factory.ReadRaw($"SELECT COUNT(*) FROM \"Facilities\" WHERE \"Id\" = '{id.ToUpperInvariant()}'", testDatabase: true).Should().Be("1");
    }

    [Fact]
    public async Task The_account_stays_real_and_is_copied_into_test_without_its_password()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (status, me) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: access, headers: InTest);
        await client.SendAsync(HttpMethod.Get, Facilities, token: access, headers: InTest);

        status.Should().Be(HttpStatusCode.OK, "sign-in and the account are read from the real database in either environment");
        me["data"]!["testEnvironmentAvailable"]!.GetValue<bool>().Should().BeTrue();
        factory.ReadRaw("SELECT COUNT(*) FROM \"AspNetUsers\" WHERE \"Email\" = 'education@dev.aiaetar.local' AND \"PasswordHash\" IS NULL", testDatabase: true)
            .Should().Be("1");
    }

    [Fact]
    public async Task The_public_site_cannot_ask_for_test_data()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();

        var (status, body) = await client.SendAsync(HttpMethod.Get, "/api/v1/public/programs", headers: InTest);

        status.Should().Be(HttpStatusCode.BadRequest);
        body.ErrorCode().Should().Be("Environment.TestNotAllowed");
    }

    [Fact]
    public async Task Asking_for_test_without_a_test_database_is_refused_rather_than_written_to_live()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (status, body) = await client.SendAsync(HttpMethod.Post, Facilities, NewFacility(), access, InTest);
        var (_, me) = await client.SendAsync(HttpMethod.Get, "/api/v1/auth/me", token: access);

        status.Should().Be(HttpStatusCode.BadRequest);
        body.ErrorCode().Should().Be("Environment.TestUnavailable");
        me["data"]!["testEnvironmentAvailable"]!.GetValue<bool>().Should().BeFalse();
        factory.ReadRaw("SELECT COUNT(*) FROM \"Facilities\" WHERE \"Email\" = 'test@academy.example'").Should().Be("0");
    }

    [Fact]
    public async Task The_test_database_has_the_same_tables_as_the_live_one()
    {
        // The test options once lacked the application's services, so Identity built the test model without passkeys
        // and the test database could not be migrated (pending model changes).
        await using var factory = new ApiFactory { WithTestDatabase = true };
        factory.CreateClient();

        factory.ReadRaw("SELECT COUNT(*) FROM sqlite_master WHERE name = 'AspNetUserPasskeys'", testDatabase: true).Should().Be("1");
    }
}
