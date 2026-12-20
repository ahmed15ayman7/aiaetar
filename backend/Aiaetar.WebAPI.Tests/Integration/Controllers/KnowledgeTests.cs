using System.Net;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

using Aiaetar.Data.Contexts;
using Aiaetar.Services.Services.AssistantService;
using Aiaetar.WebAPI.Helpers;
using Aiaetar.WebAPI.Tests.Common;

namespace Aiaetar.WebAPI.Tests.Integration.Controllers;

public class KnowledgeTests
{
    private const string Knowledge = "/api/v1/assistant/knowledge";

    private static object Entry(string status, string? answerEn = "Transfer by InstaPay.", string source = "Static", string? tool = null) => new
    {
        audience = "Visitor", source, tool, status,
        questionAr = "بتقبلوا فيزا؟", questionEn = "Do you take cards?", answerAr = "التحويل بـ InstaPay.", answerEn,
    };

    [Fact]
    public async Task The_bank_starts_with_the_catalogue_as_drafts_and_filters_by_audience_and_text()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (status, all) = await client.SendAsync(HttpMethod.Get, $"{Knowledge}?pageSize=100", token: education);
        var (_, staff) = await client.SendAsync(HttpMethod.Get, $"{Knowledge}?audience=Staff&pageSize=100", token: education);
        var (_, found) = await client.SendAsync(HttpMethod.Get, $"{Knowledge}?search=linkedin", token: education);

        status.Should().Be(HttpStatusCode.OK);
        all["data"]!["totalItems"]!.GetValue<int>().Should().Be(KnowledgeCatalog.All.Count);
        all["data"]!["items"]!.AsArray().Should().OnlyContain(x => x!["status"]!.GetValue<string>() == "Draft", "nothing reaches the assistant before someone reviews it");
        staff["data"]!["totalItems"]!.GetValue<int>().Should().Be(13);
        found["data"]!["items"]!.AsArray().Select(x => x!["questionAr"]!.GetValue<string>()).Should().ContainSingle().Which.Should().Contain("LinkedIn");
    }

    [Fact]
    public async Task A_published_answer_needs_both_languages_and_records_who_reviewed_it()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (half, halfBody) = await client.SendAsync(HttpMethod.Post, Knowledge, Entry("Published", answerEn: null), education);
        var (liveNoTool, _) = await client.SendAsync(HttpMethod.Post, Knowledge, Entry("Draft", source: "Live"), education);
        var (draft, draftBody) = await client.SendAsync(HttpMethod.Post, Knowledge, Entry("Draft", answerEn: null), education);

        half.Should().Be(HttpStatusCode.UnprocessableEntity);
        halfBody["errors"]!.AsObject().Select(e => e.Key.ToLowerInvariant()).Should().Contain("answeren");
        liveNoTool.Should().Be(HttpStatusCode.UnprocessableEntity, "a live answer must name the read it makes");
        draft.Should().Be(HttpStatusCode.Created, "a draft may be half written");
        draftBody["data"]!["reviewedAt"].Should().BeNull();

        var id = draftBody["data"]!["id"]!.GetValue<string>();
        var (published, publishedBody) = await client.SendAsync(HttpMethod.Put, $"{Knowledge}/{id}", Entry("Published"), education);
        published.Should().Be(HttpStatusCode.OK);
        publishedBody["data"]!["status"]!.GetValue<string>().Should().Be("Published");
        publishedBody["data"]!["reviewedAt"].Should().NotBeNull();
    }

    [Fact]
    public async Task The_bank_is_closed_to_roles_without_assistant_manage_and_always_reads_live()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (editor, _) = await client.LoginAsync("editor@dev.aiaetar.local");
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");

        var (refused, _) = await client.SendAsync(HttpMethod.Get, Knowledge, token: editor);
        var (_, inTest) = await client.SendAsync(HttpMethod.Get, Knowledge, token: education,
            headers: new Dictionary<string, string> { [DataEnvironment.Header] = DataEnvironment.Test });

        refused.Should().Be(HttpStatusCode.Forbidden);
        inTest["data"]!["totalItems"]!.GetValue<int>().Should().Be(KnowledgeCatalog.All.Count, "the test environment edits the same bank the site answers from");
    }

    [Fact]
    public async Task A_deleted_catalogue_question_is_not_seeded_again()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        var (education, _) = await client.LoginAsync("education@dev.aiaetar.local");
        var (_, list) = await client.SendAsync(HttpMethod.Get, $"{Knowledge}?pageSize=1", token: education);
        var id = list["data"]!["items"]![0]!["id"]!.GetValue<string>();

        var (deleted, _) = await client.SendAsync(HttpMethod.Delete, $"{Knowledge}/{id}", token: education);
        await using (var scope = factory.Services.CreateAsyncScope())
            await KnowledgeSeeder.SeedAsync(scope.ServiceProvider.GetRequiredService<AiaetarDbContext>(), NullLogger.Instance);
        var (_, after) = await client.SendAsync(HttpMethod.Get, Knowledge, token: education);

        deleted.Should().Be(HttpStatusCode.OK);
        after["data"]!["totalItems"]!.GetValue<int>().Should().Be(KnowledgeCatalog.All.Count - 1);
    }

    // An answer added to the catalogue after a database was seeded reaches that database, but only where the stored
    // answer is still empty: whatever staff wrote stays.
    [Fact]
    public async Task A_new_catalogue_answer_fills_an_empty_answer_and_never_overwrites_one()
    {
        await using var factory = new ApiFactory();
        await using var scope = factory.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<AiaetarDbContext>();
        var empty = await context.KnowledgeEntries.SingleAsync(x => x.CatalogKey == "visitor-08");
        var edited = await context.KnowledgeEntries.SingleAsync(x => x.CatalogKey == "visitor-09");
        empty.AnswerAr = null;
        edited.AnswerAr = "staff wording";
        await context.SaveChangesAsync();

        await KnowledgeSeeder.SeedAsync(context, NullLogger.Instance);

        (await context.KnowledgeEntries.AsNoTracking().SingleAsync(x => x.CatalogKey == "visitor-08")).AnswerAr
            .Should().Be(KnowledgeCatalog.All.Single(e => e.Key == "visitor-08").AnswerAr);
        (await context.KnowledgeEntries.AsNoTracking().SingleAsync(x => x.CatalogKey == "visitor-09")).AnswerAr.Should().Be("staff wording");
    }
}
