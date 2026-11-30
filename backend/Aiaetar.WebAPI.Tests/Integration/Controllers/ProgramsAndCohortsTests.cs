using System.Net;
using System.Text.Json.Nodes;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class ProgramsAndCohortsTests
{
    [Fact]
    public async Task The_public_catalog_is_anonymous_and_shows_only_published_programs_and_open_cohorts()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (status, catalog) = await client.SendAsync(HttpMethod.Get, "/api/v1/public/programs");
        var (draft, _) = await client.SendAsync(HttpMethod.Get, "/api/v1/public/programs/PRG-CRS-030");

        status.Should().Be(HttpStatusCode.OK);
        catalog["data"]!.AsArray().Select(p => p!["code"]!.GetValue<string>()).Should().HaveCount(8).And.NotContain("PRG-CRS-030");
        catalog["data"]!.AsArray().SelectMany(p => p!["openCohorts"]!.AsArray()).Select(c => c!["code"]!.GetValue<string>())
            .Should().OnlyContain(code => code.StartsWith("PRG-DIP-001") || code.StartsWith("PRG-ONL-002"));
        draft.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task A_new_cohort_is_numbered_after_the_program_and_year()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var programId = await ProgramIdAsync(client, access, "PRG-DIP-001");

        var (_, first) = await client.SendAsync(HttpMethod.Post, "/api/v1/cohorts", NewCohort(programId), access);
        var (_, second) = await client.SendAsync(HttpMethod.Post, "/api/v1/cohorts", NewCohort(programId), access);

        first["data"]!["code"]!.GetValue<string>().Should().Be("PRG-DIP-001-2031-01");
        second["data"]!["code"]!.GetValue<string>().Should().Be("PRG-DIP-001-2031-02");
    }

    [Fact]
    public async Task A_facility_cohort_needs_the_facility_name_and_trainers_must_hold_the_trainer_role()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var programId = await ProgramIdAsync(client, access, "PRG-DIP-001");
        var (_, people) = await client.SendAsync(HttpMethod.Get, "/api/v1/people?role=Staff&pageSize=1", token: access);
        var staffId = people["data"]!["items"]![0]!["id"]!.GetValue<string>();

        var (noFacility, noFacilityBody) = await client.SendAsync(HttpMethod.Post, "/api/v1/cohorts", NewCohort(programId, type: "Contract"), access);
        var (badTrainer, badTrainerBody) = await client.SendAsync(HttpMethod.Post, "/api/v1/cohorts", NewCohort(programId, trainerId: staffId), access);

        noFacility.Should().Be(HttpStatusCode.UnprocessableEntity);
        noFacilityBody["errors"]!["facilityName"].Should().NotBeNull();
        badTrainer.Should().Be(HttpStatusCode.BadRequest);
        badTrainerBody.ErrorCode().Should().Be("Cohorts.InvalidTrainer");
    }

    [Fact]
    public async Task A_program_code_is_fixed_once_it_has_cohorts()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var programId = await ProgramIdAsync(client, access, "PRG-DIP-001");

        var (status, body) = await client.SendAsync(HttpMethod.Put, $"/api/v1/programs/{programId}", new
        {
            code = "PRG-DIP-999", title = "Hotel & Hospitality Management", category = "Diploma", status = "Published", hours = 120, fee = 9500,
        }, access);

        status.Should().Be(HttpStatusCode.Conflict);
        body.ErrorCode().Should().Be("Programs.CodeLocked");
    }

    internal static async Task<string> ProgramIdAsync(HttpClient client, string access, string code)
    {
        var (_, list) = await client.SendAsync(HttpMethod.Get, $"/api/v1/programs?search={code}", token: access);
        return list["data"]!["items"]![0]!["id"]!.GetValue<string>();
    }

    private static object NewCohort(string programId, string type = "Open", string? trainerId = null) => new
    {
        programId,
        type,
        status = "Planned",
        startDate = "2031-03-01",
        endDate = "2031-04-01",
        capacity = 20,
        trainerIds = trainerId is null ? Array.Empty<string>() : [trainerId],
    };
}
