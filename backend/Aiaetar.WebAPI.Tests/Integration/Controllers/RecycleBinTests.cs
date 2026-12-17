using System.Net;

using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// A deleted record waits in the CEO's recycle bin, hidden everywhere else, until it is restored or deleted for good
// with the 2FA code.
public class RecycleBinTests
{
    private const string Bin = "/api/v1/recycle-bin";

    private static object Program(string code) => new
    {
        code,
        title = "Course for the bin",
        titleAr = "دورة للسلة",
        category = "Course",
        fee = 0,
        status = "Draft",
    };

    [Fact]
    public async Task A_deleted_program_is_hidden_listed_in_the_bin_and_restored()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, created) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("BIN-101"), ceo);
        var id = created["data"]!["id"]!.GetValue<string>();

        await client.SendAsync(HttpMethod.Delete, $"/api/v1/programs/{id}", token: ceo);
        var (hidden, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/programs/{id}", token: ceo);
        var (_, bin) = await client.SendAsync(HttpMethod.Get, Bin, token: ceo);
        var (restored, _) = await client.SendAsync(HttpMethod.Post, $"{Bin}/program/{id}/restore", new { }, ceo);
        var (back, _) = await client.SendAsync(HttpMethod.Get, $"/api/v1/programs/{id}", token: ceo);
        var (_, binAfter) = await client.SendAsync(HttpMethod.Get, Bin, token: ceo);

        hidden.Should().Be(HttpStatusCode.NotFound);
        bin["data"]!.AsArray().Should().Contain(x => x!["id"]!.GetValue<string>() == id && x["kind"]!.GetValue<string>() == "program");
        restored.Should().Be(HttpStatusCode.OK);
        back.Should().Be(HttpStatusCode.OK);
        binAfter["data"]!.AsArray().Should().NotContain(x => x!["id"]!.GetValue<string>() == id);
    }

    [Fact]
    public async Task A_code_in_the_bin_can_be_reused_and_then_blocks_the_restore()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, first) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("BIN-202"), ceo);
        var firstId = first["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Delete, $"/api/v1/programs/{firstId}", token: ceo);

        var (reused, _) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("BIN-202"), ceo);
        var (clash, clashBody) = await client.SendAsync(HttpMethod.Post, $"{Bin}/program/{firstId}/restore", new { }, ceo);

        reused.Should().Be(HttpStatusCode.Created);
        clash.Should().Be(HttpStatusCode.Conflict);
        clashBody.ErrorCode().Should().Be("RecycleBin.RestoreConflict");
    }

    [Fact]
    public async Task Deleting_for_good_needs_the_2fa_code()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (_, created) = await client.SendAsync(HttpMethod.Post, "/api/v1/programs", Program("BIN-303"), ceo);
        var id = created["data"]!["id"]!.GetValue<string>();
        await client.SendAsync(HttpMethod.Delete, $"/api/v1/programs/{id}", token: ceo);

        var (wrong, wrongBody) = await client.SendAsync(HttpMethod.Post, $"{Bin}/program/{id}/purge", new { twoFactorCode = "000000" }, ceo);
        var (purged, _) = await client.SendAsync(HttpMethod.Post, $"{Bin}/program/{id}/purge",
            new { twoFactorCode = CertificateLifecycleTests.CeoCode() }, ceo);
        var (gone, _) = await client.SendAsync(HttpMethod.Post, $"{Bin}/program/{id}/restore", new { }, ceo);

        wrong.Should().Be(HttpStatusCode.BadRequest);
        wrongBody.ErrorCode().Should().Be("Auth.StepUpFailed");
        purged.Should().Be(HttpStatusCode.OK);
        gone.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Only_the_ceo_opens_the_bin()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");

        var (status, _) = await client.SendAsync(HttpMethod.Get, Bin, token: editor);

        status.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task The_seeded_deleted_person_waits_in_the_bin()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();

        var (_, bin) = await client.SendAsync(HttpMethod.Get, Bin, token: ceo);

        bin["data"]!.AsArray().Should().Contain(x => x!["kind"]!.GetValue<string>() == "person");
    }
}
