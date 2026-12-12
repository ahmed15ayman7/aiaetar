using System.Net;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class PeopleControllerTests
{
    private const string People = "/api/v1/people";

    private static object NewTrainee(string idNumber = "29506152101238") => new
    {
        fullName = "Omar Khaled Farhat",
        fullNameAr = "عمر خالد فرحات",
        idDocumentType = "NationalId",
        idNumber,
        nationality = "EG",
        phone = "0100 555 4433",
        email = "omar.farhat@example.com",
        roles = new[] { new { role = "Trainee" } },
    };

    [Fact]
    public async Task Registering_fills_birth_date_and_gender_from_the_national_id_and_stores_it_encrypted()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (status, body) = await client.SendAsync(HttpMethod.Post, People, NewTrainee(), access);
        var id = body["data"]!["id"]!.GetValue<string>();
        var stored = factory.ReadRaw($"SELECT IdNumber FROM People WHERE Id = '{id.ToUpperInvariant()}'")
            ?? factory.ReadRaw($"SELECT IdNumber FROM People WHERE Id = '{id}'");

        status.Should().Be(HttpStatusCode.Created);
        body["data"]!["birthDate"]!.GetValue<string>().Should().Be("1995-06-15");
        body["data"]!["gender"]!.GetValue<string>().Should().Be("Male");
        body["data"]!["idNumberMasked"]!.GetValue<string>().Should().Be("2950••••••••38");
        stored.Should().StartWith("v1:").And.NotContain("29506152101238");
    }

    private static object NewRecipient(string fullName, string role = "Staff") => new
    {
        fullName,
        fullNameAr = "",
        idDocumentType = "NationalId",
        idNumber = "",
        nationality = "EG",
        phone = "",
        email = "",
        roles = new[] { new { role } },
    };

    [Fact]
    public async Task A_person_without_an_id_document_can_be_registered_when_they_are_not_a_trainee()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        // Two of them: the unique index on the ID hash must not turn the second one into a duplicate of the first.
        var (first, firstBody) = await client.SendAsync(HttpMethod.Post, People, NewRecipient("Mansour Amer"), access);
        var (second, secondBody) = await client.SendAsync(HttpMethod.Post, People, NewRecipient("Hoda Selim"), access);

        first.Should().Be(HttpStatusCode.Created);
        second.Should().Be(HttpStatusCode.Created);
        secondBody["data"]!["id"]!.GetValue<string>().Should()
            .NotBe(firstBody["data"]!["id"]!.GetValue<string>());
    }

    [Fact]
    public async Task A_trainee_still_cannot_be_registered_without_an_id_document()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (status, _) = await client.SendAsync(HttpMethod.Post, People, NewRecipient("Omar Khaled Farhat", "Trainee"), access);

        status.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task A_registered_id_document_returns_the_existing_person_instead_of_a_duplicate()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (_, first) = await client.SendAsync(HttpMethod.Post, People, NewTrainee(), access);
        var (status, second) = await client.SendAsync(HttpMethod.Post, People, NewTrainee("2950 6152 101 238"), access);

        status.Should().Be(HttpStatusCode.Conflict);
        second.ErrorCode().Should().Be("People.DuplicateIdNumber");
        second["data"]!["id"]!.GetValue<string>().Should().Be(first["data"]!["id"]!.GetValue<string>());
    }

    [Fact]
    public async Task Search_finds_by_arabic_name_without_hamza_and_by_exact_national_id_and_phone()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (_, byName) = await client.SendAsync(HttpMethod.Get, $"{People}?search={Uri.EscapeDataString("هبه مصطفي")}", token: access);
        var (_, byId) = await client.SendAsync(HttpMethod.Get, $"{People}?search=28503150101234", token: access);
        var (_, byPhone) = await client.SendAsync(HttpMethod.Get, $"{People}?search=01001112233", token: access);
        var (_, partialId) = await client.SendAsync(HttpMethod.Get, $"{People}?search=2850315", token: access);

        byName["data"]!["totalItems"]!.GetValue<int>().Should().Be(1);
        byId["data"]!["totalItems"]!.GetValue<int>().Should().Be(1);
        byPhone["data"]!["totalItems"]!.GetValue<int>().Should().Be(1);
        partialId["data"]!["totalItems"]!.GetValue<int>().Should().Be(0, "an encrypted ID only matches exactly");
    }

    [Fact]
    public async Task Filters_cover_role_and_incomplete_records_and_hide_soft_deleted_ones()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (_, all) = await client.SendAsync(HttpMethod.Get, People, token: access);
        var (_, incomplete) = await client.SendAsync(HttpMethod.Get, $"{People}?incompleteOnly=true", token: access);
        var (_, trainers) = await client.SendAsync(HttpMethod.Get, $"{People}?role=Trainer", token: access);

        all["data"]!["totalItems"]!.GetValue<int>().Should().Be(64, "65 seeded, one soft-deleted");
        incomplete["data"]!["items"]!.AsArray().Should().ContainSingle()
            .Which!["fullName"]!.GetValue<string>().Should().Be("Staff Without Contact");
        trainers["data"]!["totalItems"]!.GetValue<int>().Should().Be(7);
    }

    [Fact]
    public async Task Revealing_needs_people_view_sensitive()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (_, created) = await client.SendAsync(HttpMethod.Post, People, NewTrainee(), education);
        var id = created["data"]!["id"]!.GetValue<string>();
        var (ceo, _) = await client.LoginCeoAsync();

        var (denied, _) = await client.SendAsync(HttpMethod.Post, $"{People}/{id}/reveal", token: education);
        var (allowed, revealed) = await client.SendAsync(HttpMethod.Post, $"{People}/{id}/reveal", token: ceo);

        denied.Should().Be(HttpStatusCode.Forbidden);
        allowed.Should().Be(HttpStatusCode.OK);
        revealed["data"]!["idNumber"]!.GetValue<string>().Should().Be("29506152101238");
        revealed["data"]!["phone"]!.GetValue<string>().Should().Be("+201005554433");
    }

    [Fact]
    public async Task A_trainee_needs_both_names_phone_and_email_but_staff_do_not()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var minimal = new { fullName = "Minimal Record", idDocumentType = "Passport", idNumber = "P7654321", nationality = "JO", roles = new[] { new { role = "Trainee" } } };

        var (trainee, traineeBody) = await client.SendAsync(HttpMethod.Post, People, minimal, access);
        var (staff, staffBody) = await client.SendAsync(HttpMethod.Post, People, minimal with { roles = new[] { new { role = "Staff" } } }, access);

        trainee.Should().Be(HttpStatusCode.UnprocessableEntity);
        traineeBody["errors"]!.AsObject().Select(e => e.Key).Should().BeEquivalentTo(["fullNameAr", "phone", "email"]);
        staff.Should().Be(HttpStatusCode.Created);
        staffBody["data"]!["isComplete"]!.GetValue<bool>().Should().BeFalse();
    }

    [Fact]
    public async Task Adding_a_role_on_update_keeps_the_existing_one()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (_, created) = await client.SendAsync(HttpMethod.Post, People, NewTrainee(), access);
        var id = created["data"]!["id"]!.GetValue<string>();

        var (status, body) = await client.SendAsync(HttpMethod.Put, $"{People}/{id}", new
        {
            fullName = "Omar Khaled Farhat",
            fullNameAr = "عمر خالد فرحات",
            idDocumentType = "NationalId",
            idNumber = "29506152101238",
            nationality = "EG",
            phone = "01005554433",
            email = "omar.farhat@example.com",
            roles = new object[] { new { role = "Trainee" }, new { role = "Trainer", specialty = "Front Office", specialtyAr = "المكتب الأمامي" } },
        }, access);

        status.Should().Be(HttpStatusCode.OK);
        body["data"]!["roles"]!.AsArray().Select(r => r!["role"]!.GetValue<string>()).Should().BeEquivalentTo(["Trainee", "Trainer"]);
    }

    [Fact]
    public async Task Without_people_view_the_registry_is_closed()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("editor@dev.aiaetar.local");

        var (status, _) = await client.SendAsync(HttpMethod.Get, People, token: access);

        status.Should().Be(HttpStatusCode.Forbidden);
    }
}
