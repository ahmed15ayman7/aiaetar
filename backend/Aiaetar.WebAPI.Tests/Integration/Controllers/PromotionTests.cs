using System.Net;

using Aiaetar.Data.Contexts;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// "Activate in real data": a record made in the test environment is copied into the live database.
public class PromotionTests
{
    private static readonly Dictionary<string, string> InTest = new() { [DataEnvironment.Header] = DataEnvironment.Test };

    private static object Program(string code, string title = "Course tried in test") => new
    {
        code,
        title,
        titleAr = "دورة جربناها",
        category = "Course",
        fee = 1500,
        status = "Draft",
    };

    private static object Trainer(string idNumber) => new
    {
        fullName = "Mona Adel Trainer",
        fullNameAr = "منى عادل",
        idDocumentType = "NationalId",
        idNumber,
        nationality = "EG",
        roles = new[] { new { role = "Trainer", specialty = "Front office" } },
    };

    [Fact]
    public async Task A_cohort_brings_its_programme_modules_and_trainer_along_into_live_data()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (_, program) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("PRM-101"), ceo, InTest);
        var programId = program["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Put, $"/api/v1/programs/{programId}/modules",
            new { modules = new[] { new { title = "Welcome desk", hours = 6 }, new { title = "Reservations", hours = 8 } } }, ceo, InTest);
        var (_, trainer) = await client.SendAsync(HttpMethod.Post, "/api/v1/people", Trainer("29001011234567"), ceo, InTest);
        var trainerId = trainer["data"]!["id"]!.GetValue<string>();
        var (_, cohort) = await client.SendAsync(HttpMethod.Post, "/api/v1/cohorts", new
        {
            programId,
            type = "Open",
            status = "Planned",
            startDate = "2031-03-01",
            endDate = "2031-04-01",
            capacity = 20,
            trainerIds = new[] { trainerId },
        }, ceo, InTest);
        var cohortId = cohort["data"]!["id"]!.GetValue<string>();

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/cohorts/{cohortId}", token: ceo, headers: InTest);
        var (liveCohort, liveCohortBody) = await client.SendAsync(HttpMethod.Get, $"/api/v1/cohorts/{cohortId}", token: ceo);
        var (_, liveProgram) = await client.SendAsync(HttpMethod.Get, $"/api/v1/programs/{programId}", token: ceo);
        var (liveTrainer, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/people/{trainerId}", token: ceo);

        status.Should().Be(HttpStatusCode.OK, body.ToJsonString());
        body["data"]!["records"]!.GetValue<int>().Should().Be(3, "the cohort, its programme and its trainer");
        liveCohort.Should().Be(HttpStatusCode.OK);
        liveCohortBody["data"]!["trainers"]!.AsArray().Should().ContainSingle();
        liveProgram["data"]!["modules"]!.AsArray().Select(m => m!["title"]!.GetValue<string>()).Should().Equal("Welcome desk", "Reservations");
        liveTrainer.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Activating_again_overwrites_the_live_copy_instead_of_adding_a_second()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, program) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("PRM-202"), ceo, InTest);
        var programId = program["data"]!["id"]!.GetValue<string>();

        await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/programs/{programId}", token: ceo, headers: InTest);
        await client.SendAsync(HttpMethod.Put, $"/api/v1/programs/{programId}", Program("PRM-202", "Renamed in test"), ceo, InTest);
        var (again, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/programs/{programId}", token: ceo, headers: InTest);
        var (_, live) = await client.SendAsync(HttpMethod.Get, $"/api/v1/programs/{programId}", token: ceo);

        again.Should().Be(HttpStatusCode.OK);
        live["data"]!["title"]!.GetValue<string>().Should().Be("Renamed in test");
        factory.ReadRaw("SELECT COUNT(*) FROM Programs WHERE Code = 'PRM-202'").Should().Be("1");
    }

    [Fact]
    public async Task A_code_live_data_already_uses_is_refused_and_nothing_is_written()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("PRM-303", "The live one"), ceo);
        var (_, program) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("PRM-303", "The test one"), ceo, InTest);
        var programId = program["data"]!["id"]!.GetValue<string>();

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/programs/{programId}", token: ceo, headers: InTest);

        status.Should().Be(HttpStatusCode.Conflict);
        body.ErrorCode().Should().Be("Promotion.CodeTaken");
        factory.ReadRaw("SELECT Title FROM Programs WHERE Code = 'PRM-303'").Should().Be("The live one");
    }

    [Fact]
    public async Task Activating_from_live_data_is_refused()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, facility) = await client.SendAsync(HttpMethod.Post, "/api/v1/facilities", new { name = "Live academy" }, ceo);

        var (status, body) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/facilities/{facility["data"]!["id"]!.GetValue<string>()}", token: ceo);

        status.Should().Be(HttpStatusCode.BadRequest);
        body.ErrorCode().Should().Be("Promotion.NotInTest");
    }

    [Fact]
    public async Task A_facility_is_activated_and_an_editor_without_the_permission_cannot()
    {
        await using var factory = new ApiFactory { WithTestDatabase = true };
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");
        var (_, facility) = await client.SendAsync(HttpMethod.Post, "/api/v1/facilities", new { name = "Academy tried in test" }, ceo, InTest);
        var id = facility["data"]!["id"]!.GetValue<string>();

        var (forbidden, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/facilities/{id}", token: editor, headers: InTest);
        var (status, _) = await client.SendAsync(HttpMethod.Post, $"/api/v1/promotions/facilities/{id}", token: ceo, headers: InTest);
        var (live, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/facilities/{id}", token: ceo);

        forbidden.Should().Be(HttpStatusCode.Forbidden);
        status.Should().Be(HttpStatusCode.OK);
        live.Should().Be(HttpStatusCode.OK);
    }
}
