using System.Text.Json.Nodes;

namespace Aiaetar.Services.Services.AssistantService;

public sealed record ToolCall(string Id, string Name, string Arguments);

// One message of the conversation sent to the model: the visitor's and the assistant's turns, the assistant's tool
// calls, and the tool results answering them.
public sealed record ChatTurn(string Role, string? Content, IReadOnlyList<ToolCall>? ToolCalls = null, string? ToolCallId = null);

public sealed record ChatTool(string Name, string Description, JsonObject Parameters);

public sealed record ChatReply(string? Content, IReadOnlyList<ToolCall> ToolCalls);

// What the model made of a scanned page. A blank page is readable, with no text.
public sealed record PictureText(string Text, bool Readable = true);

// The language model behind the assistant. Null means it did not answer (no key, an error, a timeout).
public interface IChatModel
{
    bool IsConfigured { get; }
    Task<ChatReply?> CompleteAsync(IReadOnlyList<ChatTurn> messages, IReadOnlyList<ChatTool> tools, CancellationToken cancellationToken);

    // One vector of length one per text, in the same order.
    Task<IReadOnlyList<float[]>?> EmbedAsync(IReadOnlyList<string> texts, CancellationToken cancellationToken);

    // The text of a page given as a JPEG.
    Task<PictureText?> ReadPictureAsync(byte[] jpeg, CancellationToken cancellationToken);
}
