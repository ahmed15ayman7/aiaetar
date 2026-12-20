namespace Aiaetar.Services.Services.AssistantService;

public sealed record ChatTurn(string Role, string Content);

// The language model behind the assistant. Null means it did not answer (no key, an error, a timeout).
public interface IChatModel
{
    bool IsConfigured { get; }
    Task<string?> CompleteAsync(IReadOnlyList<ChatTurn> messages, CancellationToken cancellationToken);
}
