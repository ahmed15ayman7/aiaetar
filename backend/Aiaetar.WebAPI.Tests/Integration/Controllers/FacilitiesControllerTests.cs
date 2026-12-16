using System.Net;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class FacilitiesControllerTests
{
    private const string Facilities = "/api/v1/facilities";

    private static object NewFacility(string? register = "cr-2026-10001") => new
    {
        name = "Luxor Hospitality Academy",
        nameAr = "أكاديمية الأقصر للضيافة",
        commercialRegister = register,
        activity = "Hotel operations",
        activityAr = "تشغيل الفنادق",
        sites = "Luxor training kitchen",
        sitesAr = "مطبخ التدريب بالأقصر",
        email = "Quality@LuxorAcademy.Example",
        phone = "+20952330011",
        address = "Karnak Road, Luxor",
        addressAr = "طريق الكرنك، الأقصر",
    };

    [Fact]
    public async Task Registering_a_facility_stores_both_names_normalizes_the_register_and_the_email()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (status, body) = await client.SendAsync(HttpMethod.Post, Facilities, NewFacility(), access);
        var stored = factory.ReadRaw($"SELECT \"CommercialRegister\" FROM \"Facilities\" WHERE \"Id\" = '{body["data"]!["id"]!.GetValue<string>().ToUpperInvariant()}'");

        status.Should().Be(HttpStatusCode.Created);
        body["data"]!["nameAr"]!.GetValue<string>().Should().Be("أكاديمية الأقصر للضيافة");
        body["data"]!["email"]!.GetValue<string>().Should().Be("quality@luxoracademy.example");
        body["data"]!["isActive"]!.GetValue<bool>().Should().BeTrue();
        stored.Should().Be("CR-2026-10001", "the register is normalized so two spellings cannot both register");
    }

    [Fact]
    public async Task A_commercial_register_already_in_use_is_refused_in_either_case()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        await client.SendAsync(HttpMethod.Post, Facilities, NewFacility(), access);
        var (status, second) = await client.SendAsync(HttpMethod.Post, Facilities, NewFacility(" CR-2026-10001 "), access);

        status.Should().Be(HttpStatusCode.Conflict);
        second.ErrorCode().Should().Be("Facilities.DuplicateCommercialRegister");
    }

    [Fact]
    public async Task Two_facilities_without_a_commercial_register_are_allowed()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (first, _) = await client.SendAsync(HttpMethod.Post, Facilities, NewFacility(null), access);
        var (second, _) = await client.SendAsync(HttpMethod.Post, Facilities, NewFacility(null), access);

        first.Should().Be(HttpStatusCode.Created);
        second.Should().Be(HttpStatusCode.Created, "the unique index is filtered to rows that have a register");
    }

    [Fact]
    public async Task Retiring_a_facility_keeps_it_listed_and_refuses_a_second_retirement()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (_, created) = await client.SendAsync(HttpMethod.Post, Facilities, NewFacility(), access);
        var id = created["data"]!["id"]!.GetValue<string>();

        var (retired, body) = await client.SendAsync(HttpMethod.Post, $"{Facilities}/{id}/deactivate", new { }, access);
        var (again, conflict) = await client.SendAsync(HttpMethod.Post, $"{Facilities}/{id}/deactivate", new { }, access);
        var (_, retiredOnly) = await client.SendAsync(HttpMethod.Get, $"{Facilities}?isActive=false", token: access);

        retired.Should().Be(HttpStatusCode.OK);
        body["data"]!["isActive"]!.GetValue<bool>().Should().BeFalse();
        again.Should().Be(HttpStatusCode.Conflict);
        conflict.ErrorCode().Should().Be("Facilities.AlreadyInactive");
        retiredOnly["data"]!["items"]!.AsArray().Should().Contain(i => i!["id"]!.GetValue<string>() == id,
            "a retired facility stays for the certificates issued in its name");
    }

    [Fact]
    public async Task Search_finds_a_facility_by_its_arabic_name_and_by_its_register()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginCeoAsync();

        var (_, byArabicName) = await client.SendAsync(HttpMethod.Get, $"{Facilities}?search={Uri.EscapeDataString("مجموعة البحر الأحمر")}", token: access);
        var (_, byRegister) = await client.SendAsync(HttpMethod.Get, $"{Facilities}?search=cr-2021-77105", token: access);

        byArabicName["data"]!["totalItems"]!.GetValue<int>().Should().Be(1);
        byRegister["data"]!["items"]!.AsArray().Should().ContainSingle()
            .Which!["name"]!.GetValue<string>().Should().Be("Nile Catering Services");
    }

    [Fact]
    public async Task The_seeded_registry_covers_the_edge_cases_the_screens_must_show()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("quality@dev.aiaetar.local");

        var (status, all) = await client.SendAsync(HttpMethod.Get, Facilities, token: access);
        var (_, active) = await client.SendAsync(HttpMethod.Get, $"{Facilities}?isActive=true", token: access);

        status.Should().Be(HttpStatusCode.OK);
        all["data"]!["totalItems"]!.GetValue<int>().Should().Be(6);
        active["data"]!["totalItems"]!.GetValue<int>().Should().Be(5, "one seeded facility is retired");
        all["data"]!["items"]!.AsArray().Should().Contain(i => i!["name"]!.GetValue<string>().Length == 200);
    }

    [Fact]
    public async Task A_permission_without_facilities_access_is_refused_and_an_empty_name_is_a_validation_error()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (itAdmin, _) = await client.LoginAsync("it@dev.aiaetar.local");
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (list, _) = await client.SendAsync(HttpMethod.Get, Facilities, token: itAdmin);
        var (create, _) = await client.SendAsync(HttpMethod.Post, Facilities, NewFacility(), itAdmin);
        var (invalid, body) = await client.SendAsync(HttpMethod.Post, Facilities, new { name = "" }, education);

        list.Should().Be(HttpStatusCode.Forbidden);
        create.Should().Be(HttpStatusCode.Forbidden);
        invalid.Should().Be(HttpStatusCode.UnprocessableEntity);
        body.ErrorCode().Should().Be("Validation.Failed");
    }
}
