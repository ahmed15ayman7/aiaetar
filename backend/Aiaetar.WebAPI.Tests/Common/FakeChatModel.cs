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

    // One dimension per known word, so a question lands on the page that shares its words.
    private static readonly string[] Words = ["حريق", "لحوم", "إجازات"];
    public bool Embeds { get; set; } = true;
    public PictureText? Picture { get; set; } = new("نص الصفحة الممسوحة ضوئيًا عن اللحوم");
    public int PicturesRead { get; private set; }

    public Task<IReadOnlyList<float[]>?> EmbedAsync(IReadOnlyList<string> texts, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<float[]>?>(Embeds ? [.. texts.Select(t => Words.Select(w => t.Contains(w) ? 1f : 0f).ToArray())] : null);

    public Task<PictureText?> ReadPictureAsync(byte[] jpeg, CancellationToken cancellationToken)
    {
        PicturesRead++;
        return Task.FromResult(Picture);
    }
}
