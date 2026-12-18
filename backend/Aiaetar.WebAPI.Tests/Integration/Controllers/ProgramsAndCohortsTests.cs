using System.Net;
using System.Text.Json.Nodes;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using Aiaetar.Data.Contexts;
using Aiaetar.Data.Enums;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class ProgramsAndCohortsTests
{
    [Fact]
    public async Task A_programme_picture_goes_public_only_with_a_published_programme_and_nothing_else_passes_for_one()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (status, picture) = await client.SendFormAsync("/api/v1/programs/images", new Dictionary<string, string>(), SampleFiles.Png, "course.png", ceo);
        var (pdfStatus, pdf) = await client.SendFormAsync("/api/v1/programs/images", new Dictionary<string, string>(), SampleFiles.Pdf, "course.pdf", ceo);
        var (_, document) = await client.SendFormAsync("/api/v1/documents/files", new Dictionary<string, string>(), SampleFiles.Png, "evidence.png", ceo);
        var id = picture["data"]!["id"]!.GetValue<string>();
        var url = picture["data"]!["url"]!.GetValue<string>();
        var path = new Uri(url).AbsolutePath;
        var ct = TestContext.Current.CancellationToken;

        var unused = await client.GetAsync(path, ct);
        using var signedIn = new HttpRequestMessage(HttpMethod.Get, $"/api/v1/files/{id}");
        signedIn.Headers.Authorization = new("Bearer", ceo);
        var dashboard = await client.SendAsync(signedIn, ct);

        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
            var published = await db.Programs.FirstAsync(p => p.Status == ProgramStatus.Published, ct);
            published.ImagePath = url;
            await db.SaveChangesAsync(ct);
        }
        var shown = await client.GetAsync(path, ct);
        var otherBucket = await client.GetAsync($"/api/v1/public/programs/images/{document["data"]!["id"]!.GetValue<string>()}", ct);

        status.Should().Be(HttpStatusCode.Created);
        path.Should().Be($"/api/v1/public/programs/images/{id}");
        pdfStatus.Should().Be(HttpStatusCode.UnsupportedMediaType);
        pdf.ErrorCode().Should().Be("Programs.ImageNotPicture");
        unused.StatusCode.Should().Be(HttpStatusCode.NotFound, "no published programme shows it yet");
        dashboard.StatusCode.Should().Be(HttpStatusCode.OK, "the dashboard previews a draft's picture through the signed-in route");
        shown.StatusCode.Should().Be(HttpStatusCode.OK);
        shown.Content.Headers.ContentType!.MediaType.Should().Be("image/png");
        otherBucket.StatusCode.Should().Be(HttpStatusCode.NotFound, "a supporting document must not go public through this route");
    }

    [Fact]
    public async Task The_public_catalog_is_anonymous_and_shows_only_published_programs_and_open_cohorts()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var (status, catalog) = await client.SendAsync(HttpMethod.Get, "/api/v1/public/programs");
        var (draft, _) = await client.SendAsync(HttpMethod.Get, "/api/v1/public/programs/PRG-CRS-030");

        status.Should().Be(HttpStatusCode.OK);
        // What the catalogue shows is whatever the seeder published, read from the database so that seeding another
        // program does not leave a count here to maintain.
        await using var scope = factory.Services.CreateAsyncScope();
        var published = await scope.ServiceProvider.GetRequiredService<AiaetarDbContext>()
            .Programs.Where(p => p.Status == ProgramStatus.Published).Select(p => p.Code).ToListAsync();
        catalog["data"]!.AsArray().Select(p => p!["code"]!.GetValue<string>()).Should().BeEquivalentTo(published)
            .And.NotContain("PRG-CRS-030");
        catalog["data"]!.AsArray().SelectMany(p => p!["openCohorts"]!.AsArray()).Select(c => c!["code"]!.GetValue<string>())
            .Should().OnlyContain(code => code.StartsWith("PRG-DIP-001") || code.StartsWith("PRG-ONL-002"));
        draft.Should().Be(HttpStatusCode.NotFound);
    }

    // What the website's card draws comes from the catalogue, and a duration nobody recorded comes out as nothing at
    // all - not as zero, and not as a number derived from weeks.
    [Fact]
    public async Task The_public_catalog_carries_the_card_and_no_duration_nobody_recorded()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (access, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (_, catalog) = await client.SendAsync(HttpMethod.Get, "/api/v1/public/programs");
        var hotel = catalog["data"]!.AsArray().Single(p => p!["code"]!.GetValue<string>() == "PRG-DIP-001")!;
        hotel["hours"]!.GetValue<int>().Should().Be(120);
        hotel["siteCategory"]!.GetValue<string>().Should().Be("Diploma");
        hotel["delivery"]!.GetValue<string>().Should().Be("Blended");
        hotel["level"]!.GetValue<string>().Should().Be("Intermediate");
        hotel["imagePath"]!.GetValue<string>().Should().Be("/images/hotel.png");
        hotel["fee"]!.GetValue<decimal>().Should().Be(9500, "the fee stays in the payload; the site renders no price");

        // A program whose hours nobody has given yet.
        var id = await ProgramIdAsync(client, access, "PRG-CRS-019");
        var (status, _) = await client.SendAsync(HttpMethod.Put, $"/api/v1/programs/{id}", new
        {
            code = "PRG-CRS-019",
            title = "Customer Service Skills",
            category = "Course",
            status = "Published",
            hours = (int?)null,
            fee = 2500,
            siteCategory = "Short",
            delivery = "Onsite",
        }, access);
        status.Should().Be(HttpStatusCode.OK);

        var (_, after) = await client.SendAsync(HttpMethod.Get, "/api/v1/public/programs/PRG-CRS-019");
        after["data"]!["hours"].Should().BeNull("no figure was recorded, so none is sent");
        after["data"]!["level"].Should().BeNull();
        after["data"]!["siteCategory"]!.GetValue<string>().Should().Be("Short");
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
