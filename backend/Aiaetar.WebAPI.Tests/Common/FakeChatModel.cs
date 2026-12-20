using Aiaetar.Services.Services.AssistantService;

namespace Aiaetar.WebAPI.Tests.Common;

// Stands in for OpenAI: records what was sent and answers from a script. Queued replies go first (tool calls, say),
// then the fixed Reply; a null Reply is no answer.
public sealed class FakeChatModel : IChatModel
{
    public bool IsConfigured { get; set; } = true;
    public string? Reply { get; set; } = "أهلًا بيك.";
    public Queue<ChatReply> Script { get; } = new();
    public List<(IReadOnlyList<ChatTurn> Messages, IReadOnlyList<ChatTool> Tools)> Calls { get; } = [];

    public Task<ChatReply?> CompleteAsync(IReadOnlyList<ChatTurn> messages, IReadOnlyList<ChatTool> tools, CancellationToken cancellationToken)
    {
        Calls.Add(([.. messages], tools));
        if (Script.TryDequeue(out var scripted))
            return Task.FromResult<ChatReply?>(scripted);
        return Task.FromResult(Reply is null ? null : new ChatReply(Reply, []));
    }
}
