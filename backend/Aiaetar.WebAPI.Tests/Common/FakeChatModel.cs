using Aiaetar.Services.Services.AssistantService;

namespace Aiaetar.WebAPI.Tests.Common;

// Stands in for OpenAI: records what was sent and answers with a fixed reply, or nothing when Reply is null.
public sealed class FakeChatModel : IChatModel
{
    public bool IsConfigured { get; set; } = true;
    public string? Reply { get; set; } = "أهلًا بيك.";
    public List<IReadOnlyList<ChatTurn>> Calls { get; } = [];

    public Task<string?> CompleteAsync(IReadOnlyList<ChatTurn> messages, CancellationToken cancellationToken)
    {
        Calls.Add(messages);
        return Task.FromResult(Reply);
    }
}
