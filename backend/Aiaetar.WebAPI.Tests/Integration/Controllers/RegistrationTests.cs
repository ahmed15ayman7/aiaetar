using System.Net;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

using Aiaetar.Data.Contexts;
using Aiaetar.Services.Services.BulkIssueService;
using Aiaetar.Services.Services.InAppNotificationService;
using Aiaetar.WebAPI.Helpers;
using Aiaetar.WebAPI.Tests.Common;

using static Aiaetar.WebAPI.Tests.Integration.Controllers.CertificateLifecycleTests;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

// A program's registration page: staff write its questions, a visitor answers them, staff follow the request up.
public class RegistrationTests
{
    private const string Pages = "/api/v1/registration-pages";

    private static string Public(string slug) => $"/api/v1/public/registration/{slug}";

    private static async Task<string> ProgramIdAsync(HttpClient client, string token, int index = 0) =>
        (await client.SendAsync(HttpMethod.Get, "/api/v1/programs?category=Diploma", token: token)).Body["data"]!["items"]![index]!["id"]!.GetValue<string>();

    private static object Page(string slug, bool open = true, params object[] questions) => new { slug, isOpen = open, receivesAr = "شهادة\n\nمشروع", questions };

    private static object Applicant(object answers, string? website = null) =>
        new { name = " Omar Ali ", email = "Omar@Example.com", phone = "+201000000001", answers, website };

    [Fact]
    public async Task A_program_gets_a_page_a_visitor_answers_it_and_staff_accept_the_request()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var program = await ProgramIdAsync(client, ceo);

        var (_, fresh) = await client.SendAsync(HttpMethod.Get, $"{Pages}/{program}", token: ceo);
        var (saved, page) = await client.SendAsync(HttpMethod.Put, $"{Pages}/{program}", Page(" Hotel-2027 ", true,
            new { labelAr = "الوظيفة", label = "Job title", type = "Text", required = true },
            new { labelAr = "الميعاد", type = "Choice", options = new[] { "صباحي", " مسائي ", "" } },
            new { labelAr = "الخبرة", type = "Number" },
            new { labelAr = "البداية", type = "Date" }), ceo);
        var ids = page["data"]!["questions"]!.AsArray().Select(q => q!["id"]!.GetValue<string>()).ToArray();
        var (_, seen) = await client.SendAsync(HttpMethod.Get, Public("hotel-2027"));

        fresh["data"]!["exists"]!.GetValue<bool>().Should().BeFalse();
        saved.Should().Be(HttpStatusCode.OK);
        seen["data"]!["receives"]!.AsArray().Should().HaveCount(2);
        seen["data"]!["questions"]![0]!["label"]!.GetValue<string>().Should().Be("Job title");
        seen["data"]!["questions"]![1]!["label"]!.GetValue<string>().Should().Be("الميعاد", "a question with no English wording shows its Arabic one");
        seen["data"]!["questions"]![1]!["options"]!.AsArray().Should().HaveCount(2);

        // Each question's own rule, then a bot, then a good request.
        var (bad, badBody) = await client.SendAsync(HttpMethod.Post, Public("hotel-2027"),
            Applicant(new Dictionary<string, string> { [ids[1]] = "ليلي", [ids[2]] = "many", [ids[3]] = "soon" }));
        var (bot, _) = await client.SendAsync(HttpMethod.Post, Public("hotel-2027"), Applicant(new { }, "http://spam.example"));
        var (sent, _) = await client.SendAsync(HttpMethod.Post, Public("hotel-2027"),
            Applicant(new Dictionary<string, string> { [ids[0]] = "Front office", [ids[1]] = "مسائي", [ids[2]] = "3" }));

        bad.Should().Be(HttpStatusCode.UnprocessableEntity);
        badBody["errors"]!.AsObject().Select(e => e.Key).Should().BeEquivalentTo(ids.Select(id => $"answers.{id}"));
        bot.Should().Be(HttpStatusCode.OK);
        sent.Should().Be(HttpStatusCode.OK);

        var (_, list) = await client.SendAsync(HttpMethod.Get, $"{Pages}/{program}/registrations?status=New&search=OMAR", token: ceo);
        var row = list["data"]!["items"]!.AsArray().Should().ContainSingle().Subject!;
        row["name"]!.GetValue<string>().Should().Be("Omar Ali");
        row["email"]!.GetValue<string>().Should().Be("omar@example.com");
        row["answers"]![1]!["value"]!.GetValue<string>().Should().Be("مسائي");

        // The bell tells whoever runs the programs, and nobody else.
        var id = row["id"]!.GetValue<string>();
        var (_, bell) = await client.SendAsync(HttpMethod.Get, "/api/v1/notifications/in-app", token: ceo);
        bell["data"]!["items"]![0]!["type"]!.GetValue<string>().Should().Be(InAppNotificationTypes.RegistrationReceived);
        bell["data"]!["items"]![0]!["relatedId"]!.GetValue<string>().Should().Be(id);

        var (unknown, _) = await client.SendAsync(HttpMethod.Put, $"/api/v1/registrations/{id}/status", new { status = "7" }, ceo);
        var (accepted, _) = await client.SendAsync(HttpMethod.Put, $"/api/v1/registrations/{id}/status", new { status = "Accepted" }, ceo);
        var (_, all) = await client.SendAsync(HttpMethod.Get, Pages, token: ceo);
        unknown.Should().Be(HttpStatusCode.UnprocessableEntity);
        accepted.Should().Be(HttpStatusCode.OK);
        var counts = all["data"]!.AsArray().Should().ContainSingle().Subject!["counts"]!;
        counts["new"]!.GetValue<int>().Should().Be(0);
        counts["accepted"]!.GetValue<int>().Should().Be(1);

        // A program people registered for stays.
        var (deleted, _) = await client.SendAsync(HttpMethod.Delete, $"/api/v1/programs/{program}", token: ceo);
        deleted.Should().Be(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task The_export_keeps_the_answers_to_a_question_that_was_removed()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var program = await ProgramIdAsync(client, ceo);
        var (_, page) = await client.SendAsync(HttpMethod.Put, $"{Pages}/{program}", Page("x", true,
            new { labelAr = "الدولة", type = "Text" }, new { labelAr = "الوظيفة", type = "Text" }), ceo);
        var ids = page["data"]!["questions"]!.AsArray().Select(q => q!["id"]!.GetValue<string>()).ToArray();
        await client.SendAsync(HttpMethod.Post, Public("x"), Applicant(new Dictionary<string, string> { [ids[0]] = "Egypt", [ids[1]] = "=1+1" }));

        // The first question goes, the second is reworded and keeps its answer.
        await client.SendAsync(HttpMethod.Put, $"{Pages}/{program}", Page("x", true,
            new { labelAr = "سؤال جديد", type = "Text" }, new { id = ids[1], labelAr = "المسمى الوظيفي", type = "Text" }), ceo);
        var (refused, body) = await client.SendAsync(HttpMethod.Post, $"{Pages}/{program}/registrations/export", new { twoFactorCode = "000000" }, ceo);
        using var file = await client.PostRawAsync($"{Pages}/{program}/registrations/export", new { twoFactorCode = CeoCode() }, ceo);
        var bytes = await file.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken);
        var rows = ExcelSheet.Read(new MemoryStream(bytes), 8)!;
        var (_, trail) = await client.SendAsync(HttpMethod.Get, "/api/v1/audit?entity=Registration&action=Exported", token: ceo);

        refused.Should().Be(HttpStatusCode.BadRequest);
        body.ErrorCode().Should().Be("Auth.StepUpFailed");
        rows[0].Cells.Should().Equal("Received", "Full name", "Email", "Phone", "سؤال جديد", "المسمى الوظيفي", "الدولة", "Status");
        rows[1].Cells[1..].Should().Equal("Omar Ali", "omar@example.com", "+201000000001", "", "=1+1", "Egypt", "New");
        trail["data"]!["items"]!.AsArray().Should().ContainSingle();
        using var workbook = DocumentFormat.OpenXml.Packaging.SpreadsheetDocument.Open(new MemoryStream(bytes), false);
        new DocumentFormat.OpenXml.Validation.OpenXmlValidator().Validate(workbook, TestContext.Current.CancellationToken).Should().BeEmpty("Excel must open the file without repairing it");
    }

    [Fact]
    public async Task A_closed_page_takes_no_requests_and_an_address_belongs_to_one_program()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        var (first, second) = (await ProgramIdAsync(client, ceo), await ProgramIdAsync(client, ceo, 1));
        await client.SendAsync(HttpMethod.Put, $"{Pages}/{first}", Page("taken", open: false), ceo);

        var (closed, closedBody) = await client.SendAsync(HttpMethod.Post, Public("taken"), Applicant(new { }));
        var (missing, _) = await client.SendAsync(HttpMethod.Get, Public("nothing-here"));
        var (clash, clashBody) = await client.SendAsync(HttpMethod.Put, $"{Pages}/{second}", Page("TAKEN"), ceo);
        var (badAddress, _) = await client.SendAsync(HttpMethod.Put, $"{Pages}/{second}", Page("a/b"), ceo);
        var (noChoices, _) = await client.SendAsync(HttpMethod.Put, $"{Pages}/{second}", Page("b", true, new { labelAr = "س", type = "Choice" }), ceo);

        closed.Should().Be(HttpStatusCode.Conflict);
        closedBody.ErrorCode().Should().Be("RegistrationPages.Closed");
        missing.Should().Be(HttpStatusCode.NotFound);
        clash.Should().Be(HttpStatusCode.Conflict);
        clashBody.ErrorCode().Should().Be("RegistrationPages.SlugExists");
        badAddress.Should().Be(HttpStatusCode.UnprocessableEntity);
        noChoices.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task The_requests_need_the_programs_permission_and_the_export_its_own()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (it, _) = await SignInWithTwoFactorAsync(client, "it@dev.aiaetar.local"); // no programs.manage
        var (education, key) = await SignInWithTwoFactorAsync(client, "education@dev.aiaetar.local"); // programs.manage, no reports.export
        var program = await ProgramIdAsync(client, education);

        var (anonymous, _) = await client.SendAsync(HttpMethod.Get, Pages);
        var (refused, _) = await client.SendAsync(HttpMethod.Get, Pages, token: it);
        var (allowed, _) = await client.SendAsync(HttpMethod.Get, Pages, token: education);
        using var export = await client.PostRawAsync($"{Pages}/{program}/registrations/export", new { twoFactorCode = Totp.Now(key) }, education);

        anonymous.Should().Be(HttpStatusCode.Unauthorized);
        refused.Should().Be(HttpStatusCode.Forbidden);
        allowed.Should().Be(HttpStatusCode.OK);
        export.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    // The message is, line for line, what the site used to send for the IMS diploma.
    [Fact]
    public async Task The_ims_requests_move_out_of_the_messages_once_and_the_page_stays_as_staff_left_it()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (ceo, _) = await client.LoginCeoAsync();
        const string old = "تسجيل في الدبلومة المهنية في نظم الإدارة المتكاملة (IMS)\nالدولة: Egypt\nالوظيفة: QA officer\nملاحظات: first\r\nجهة العمل: not an employer";
        await client.SendAsync(HttpMethod.Post, "/api/v1/public/contact", new { name = "Omar Ali", email = "omar@example.com", phone = "+201000000001", message = old });
        await client.SendAsync(HttpMethod.Post, "/api/v1/public/contact", new { name = "Mona", email = "mona@example.com", phone = "+201000000002", message = "A question" });

        async Task SeedAsync()
        {
            await using var scope = factory.Services.CreateAsyncScope();
            await ImsRegistrationSeeder.SeedAsync(scope.ServiceProvider.GetRequiredService<AiaetarDbContext>(), NullLogger.Instance);
        }
        await SeedAsync();
        var (_, pages) = await client.SendAsync(HttpMethod.Get, Pages, token: ceo);
        var program = pages["data"]![0]!["programId"]!.GetValue<string>();
        var (_, page) = await client.SendAsync(HttpMethod.Get, Public("ims"));
        var (_, moved) = await client.SendAsync(HttpMethod.Get, $"{Pages}/{program}/registrations", token: ceo);
        var (_, messages) = await client.SendAsync(HttpMethod.Get, "/api/v1/contact-messages", token: ceo);
        await client.SendAsync(HttpMethod.Put, $"{Pages}/{program}", Page("ims-2027", open: false), ceo);
        await SeedAsync();
        var (_, again) = await client.SendAsync(HttpMethod.Get, Pages, token: ceo);

        page["data"]!["feeText"]!.GetValue<string>().Should().Be("350 USD");
        page["data"]!["modules"]!.AsArray().Should().HaveCount(5);
        var row = moved["data"]!["items"]!.AsArray().Should().ContainSingle().Subject!;
        row["answers"]!.AsArray().Select(a => a!["value"]!.GetValue<string>())
            .Should().Equal("Egypt", "QA officer", "", "first\r\nجهة العمل: not an employer");
        row["answers"]![0]!["questionId"]!.GetValue<string>().Should().Be(page["data"]!["questions"]![0]!["id"]!.GetValue<string>());
        messages["data"]!["items"]!.AsArray().Should().ContainSingle().Subject!["name"]!.GetValue<string>().Should().Be("Mona");
        var kept = again["data"]!.AsArray().Should().ContainSingle().Subject!;
        kept["slug"]!.GetValue<string>().Should().Be("ims-2027");
        kept["isOpen"]!.GetValue<bool>().Should().BeFalse();
    }
}
