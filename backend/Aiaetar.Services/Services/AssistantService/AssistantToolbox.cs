using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Repository.Interfaces;
using Aiaetar.Services.Services.BadgeService;
using Aiaetar.Services.Services.MagazineService;
using Aiaetar.Services.Services.ProgramService;
using Aiaetar.Services.Services.VerificationService;
using Aiaetar.Services.Services.VerificationService.Dtos;
using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.AssistantService;

// The live reads the model may ask for. Each goes through the same public service the site's page uses, so the
// assistant can never show more than the page does: no fees (the site shows none), no ID numbers, no revocation reason.
public partial class AssistantToolbox(
    IProgramService programs,
    IMagazineService magazine,
    IBadgeService badges,
    IVerificationService verification,
    IOptions<UrlSettings> urls,
    IUnitOfWork unitOfWork,
    TimeProvider timeProvider,
    ILogger<AssistantToolbox> logger)
{
    internal static JsonObject Parameters(params (string Name, string Description)[] required) => new()
    {
        ["type"] = "object",
        ["properties"] = new JsonObject(required.Select(p =>
            KeyValuePair.Create(p.Name, (JsonNode?)new JsonObject { ["type"] = "string", ["description"] = p.Description }))),
        ["required"] = new JsonArray([.. required.Select(p => (JsonNode)p.Name)]),
        ["additionalProperties"] = false,
    };

    // Arabic stays readable (and costs the model far fewer tokens) instead of \u-escaped; the result is never HTML.
    internal static readonly JsonSerializerOptions Json = new(JsonSerializerOptions.Web) { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

    public static readonly IReadOnlyList<ChatTool> Definitions =
    [
        new(AssistantTools.Programs, "Lists the programmes published on the website: code, title, category, delivery, hours, certificate validity.", Parameters()),
        new(AssistantTools.Cohorts, "Lists the open cohorts (start and end dates, place, seats left) of one programme, by its code from the programmes tool.",
            Parameters(("program_code", "The programme's code, e.g. HM-101."))),
        new(AssistantTools.Magazine, "Lists the latest published magazine issues with their links.", Parameters()),
        new(AssistantTools.Badge, "Checks a facility's qualification badge in the public badge register, by the badge number.",
            Parameters(("number", "The badge number printed on the badge."))),
        new(AssistantTools.Verify, "Checks a certificate, the same check as the verification page. Needs both the serial printed on the certificate and the holder's first name, as the visitor gave them.",
            Parameters(("serial", "The certificate's serial."), ("first_name", "The holder's first name."))),
        new(Unanswered, "Records a question that neither the knowledge base nor the other tools answer, so the institute can add the answer. Call it once per such question, then point to the contact page.",
            Parameters(("question", "The visitor's question, short, in their own language, without any name, number, email or phone."))),
    ];

    // Not a knowledge-entry tool (AssistantTools.All): no entry answers "from" it.
    public const string Unanswered = "log_unanswered";

    public async Task<string> RunAsync(ToolCall call, VerificationContext context)
    {
        var arguments = Arguments(call);
        string Arg(string name) => Argument(arguments, name);

        logger.LogInformation("Assistant tool {Tool} called", call.Name);
        object result = call.Name switch
        {
            AssistantTools.Programs => await ProgramsAsync(),
            AssistantTools.Cohorts => await CohortsAsync(Arg("program_code")),
            AssistantTools.Magazine => await MagazineAsync(),
            AssistantTools.Badge => await BadgeAsync(Arg("number")),
            AssistantTools.Verify => await VerifyAsync(Arg("serial"), Arg("first_name"), context),
            Unanswered => await RecordUnansweredAsync(arguments?["question"] is JsonValue v && v.TryGetValue<string>(out var q) ? q : ""),
            _ => new { error = "unknown tool" },
        };
        return JsonSerializer.Serialize(result, Json);
    }

    // A model's arguments are untrusted text: anything that is not a JSON object is no arguments.
    internal static JsonObject? Arguments(ToolCall call)
    {
        try
        {
            return JsonNode.Parse(call.Arguments) as JsonObject;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    internal static string Argument(JsonObject? arguments, string name)
    {
        var value = arguments?[name] is JsonValue v && v.TryGetValue<string>(out var text) ? text.Trim() : "";
        return value.Length > 64 ? value[..64] : value;
    }

    private string Link(string path) => urls.Value.SiteLink(path);

    private async Task<object> ProgramsAsync()
    {
        var result = await programs.GetPublishedAsync();
        return new
        {
            page = Link("/programs"),
            programmes = (result.Data ?? []).Select(p => new { p.Code, p.Title, category = p.SiteCategory, p.Delivery, p.Level, p.Hours, p.ValidityMonths }),
        };
    }

    private async Task<object> CohortsAsync(string code)
    {
        if (code.Length == 0)
            return new { error = "programme code missing" };
        var result = await programs.GetPublishedByCodeAsync(code);
        if (result.Data is not { } program)
            return new { found = false, page = Link("/programs") };
        return new
        {
            found = true,
            program.Code,
            program.Title,
            page = Link("/programs"),
            openCohorts = program.OpenCohorts.Select(c => new { c.StartDate, c.EndDate, place = c.Location ?? "online", c.SeatsLeft }),
        };
    }

    private async Task<object> MagazineAsync()
    {
        var result = await magazine.GetPublicIssuesAsync(null, 1, 3);
        return new
        {
            page = Link("/magazine"),
            issues = (result.Data?.Items ?? []).Select(i => new
            {
                i.Number, i.Title, i.TitleAr, i.PublishedAt,
                link = Link($"/magazine/issues/{i.Year}-{i.Month:00}"),
            }),
        };
    }

    private async Task<object> BadgeAsync(string number)
    {
        if (number.Length == 0)
            return new { error = "badge number missing" };
        var result = await badges.VerifyAsync(number);
        if (result.Data is not { } badge)
            return new { found = false };
        return new { found = true, badge.Status, badge.FacilityName, badge.Field, badge.Number, badge.IssuedAt, badge.ExpiresAt, badge.Disclaimer };
    }

    private async Task<object> VerifyAsync(string serial, string firstName, VerificationContext context)
    {
        if (serial.Length == 0 || firstName.Length == 0)
            return new { error = "ask the visitor for both the serial and the holder's first name" };

        // The same counter as the page: repeated misses from one address need the page's human check, which a chat cannot pass.
        var result = await verification.SearchAsync(new VerificationSearchDto { Serial = serial, FirstName = firstName }, context);
        if (!result.Success)
            return new { error = "the visitor must use the verification page", page = Link("/verify") };

        var found = result.Data!.Results.FirstOrDefault();
        if (found?.Certificate is not { } c)
            return new { found = false, page = Link("/verify") };
        return new { found = true, found.Status, c.HolderName, c.Title, c.FacilityName, c.IssuedAt, c.ExpiresAt, page = c.VerifyUrl };
    }

    private async Task<object> RecordUnansweredAsync(string question)
    {
        var (text, key) = Unanswerable(question);
        if (key.Length == 0)
            return new { error = "question missing" };
        await unitOfWork.RecordUnansweredQuestionAsync(key, text, timeProvider.GetUtcNow().UtcDateTime);
        return new { recorded = true, contact = Link("/contact") };
    }

    // What is stored for a question: masked and trimmed text, and the key that makes the same question one row.
    // Any run of five or more digits (an ID, a phone, a serial) is masked, whatever the model was told.
    public static (string Text, string Key) Unanswerable(string question)
    {
        var text = Spaces().Replace(Digits().Replace(question, "•••"), " ").Trim();
        if (text.Length > 300)
            text = text[..300];
        var key = Spaces().Replace(Punctuation().Replace(text.ToLowerInvariant(), " "), " ").Trim();
        return (text, key);
    }

    [GeneratedRegex(@"[0-9\u0660-\u0669\u06F0-\u06F9][0-9\u0660-\u0669\u06F0-\u06F9\s\-]{3,}[0-9\u0660-\u0669\u06F0-\u06F9]")]
    private static partial Regex Digits();

    [GeneratedRegex(@"\s+")]
    private static partial Regex Spaces();

    [GeneratedRegex(@"[\p{P}\p{S}]")]
    private static partial Regex Punctuation();
}
