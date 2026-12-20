using System.Text.Json.Nodes;

namespace Aiaetar.Services.Services.AssistantService;

public sealed record ToolCall(string Id, string Name, string Arguments);

// One message of the conversation sent to the model: the visitor's and the assistant's turns, the assistant's tool
// calls, and the tool results answering them.
public sealed record ChatTurn(string Role, string? Content, IReadOnlyList<ToolCall>? ToolCalls = null, string? ToolCallId = null);

public sealed record ChatTool(string Name, string Description, JsonObject Parameters);

public sealed record ChatReply(string? Content, IReadOnlyList<ToolCall> ToolCalls);

// The language model behind the assistant. Null means it did not answer (no key, an error, a timeout).
public interface IChatModel
{
    bool IsConfigured { get; }
    Task<ChatReply?> CompleteAsync(IReadOnlyList<ChatTurn> messages, IReadOnlyList<ChatTool> tools, CancellationToken cancellationToken);
}
