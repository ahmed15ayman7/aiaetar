using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;

using Aiaetar.Services.Helper;
using Aiaetar.Services.Resources;
using Aiaetar.Services.Services.AssistantService.Dtos;

namespace Aiaetar.Services.Services.AssistantService;

// One question put to the model, with the lookups it asks for on the way to its answer. Shared by every assistant.
public class ChatRunner(IChatModel model, IStringLocalizer<SharedResource> localizer, ILogger<ChatRunner> logger)
{
    // The model may ask for live data in up to two rounds; the third offers no tools, so it has to answer.
    private const int Rounds = 3;
    private const int CallsPerRound = 3;
    private const string TooManyCalls = """{"error":"too many lookups at once"}""";

    // With no tools to offer, a reply that asks for one anyway is no answer.
    public async Task<ServiceResult<string>> RunAsync(string system, ChatRequestDto request, IReadOnlyList<ChatTool> tools,
        Func<ToolCall, Task<string>> run, CancellationToken cancellationToken)
    {
        var turns = new List<ChatTurn> { new("system", system) };
        turns.AddRange(request.Messages.Select(m => new ChatTurn(m.Role, m.Content.Trim())));

        for (var round = 1; round <= Rounds; round++)
        {
            var reply = await model.CompleteAsync(turns, round < Rounds ? tools : [], cancellationToken);
            if (reply is null)
                return Unavailable();

            if (reply.ToolCalls.Count == 0)
            {
                if (string.IsNullOrWhiteSpace(reply.Content))
                    return Unavailable();
                logger.LogInformation("Assistant answered a {Turns}-message conversation in {Rounds} rounds", request.Messages.Count, round);
                return ServiceResult<string>.Ok(reply.Content);
            }

            if (tools.Count == 0)
                return Unavailable();

            // The model needs an answer for every call id; calls past the cap are refused, not run.
            turns.Add(new ChatTurn("assistant", reply.Content, reply.ToolCalls));
            for (var i = 0; i < reply.ToolCalls.Count; i++)
            {
                var call = reply.ToolCalls[i];
                turns.Add(new ChatTurn("tool", i < CallsPerRound ? await run(call) : TooManyCalls, ToolCallId: call.Id));
            }
        }

        return Unavailable();
    }

    private ServiceResult<string> Unavailable() =>
        ServiceResult<string>.Fail(localizer["Assistant.Unavailable"], "Assistant.Unavailable", 503);
}
