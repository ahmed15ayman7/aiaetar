using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;

using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.AssistantService;

// OpenAI Chat Completions over plain HTTP, with function calling for the live tools; no SDK.
public class OpenAiChatModel(HttpClient http, IOptions<AssistantSettings> options, ILogger<OpenAiChatModel> logger) : IChatModel
{
    // A reply that takes longer than this is no use to someone waiting in a chat window.
    private static readonly TimeSpan ReplyTimeout = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan PictureTimeout = TimeSpan.FromSeconds(100);

    // The embedding model takes 8,192 tokens; a character is at most about one, in Arabic.
    private const int MaxEmbeddedLength = 6000;

    private const string PicturePrompt = """
        This is a scanned page of a facility's operating manual, usually in Arabic. Write out all its text exactly as it is, in reading order, with nothing added, translated, corrected or summed up.
        Put each table row on one line with " | " between cells. For a diagram, write its labels.
        Write [?] for a word you cannot read. If the page has no text, reply only BLANK. If most of its text cannot be read, reply only UNREADABLE.
        """;

    private readonly AssistantSettings settings = options.Value;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(settings.ApiKey);

    public async Task<ChatReply?> CompleteAsync(IReadOnlyList<ChatTurn> messages, IReadOnlyList<ChatTool> tools, CancellationToken cancellationToken)
    {
        var payload = new JsonObject
        {
            ["model"] = settings.Model,
            ["messages"] = new JsonArray([.. messages.Select(Message)]),
            ["temperature"] = 0.2,
            ["max_tokens"] = 1500,
        };
        if (tools.Count > 0)
            payload["tools"] = new JsonArray([.. tools.Select(t => (JsonNode)new JsonObject
            {
                ["type"] = "function",
                ["function"] = new JsonObject { ["name"] = t.Name, ["description"] = t.Description, ["parameters"] = t.Parameters.DeepClone() },
            })]);

        var message = (await PostAsync("chat/completions", payload, ReplyTimeout, cancellationToken))?["choices"]?[0]?["message"];
        if (message is null)
            return null;
        var calls = (message["tool_calls"] as JsonArray ?? [])
            .Select(c => (Id: c?["id"]?.GetValue<string>(), Name: c?["function"]?["name"]?.GetValue<string>(), Arguments: c?["function"]?["arguments"]?.GetValue<string>()))
            .Where(c => c.Id is not null && c.Name is not null)
            .Select(c => new ToolCall(c.Id!, c.Name!, c.Arguments ?? "{}"))
            .ToList();
        return new ChatReply(message["content"]?.GetValue<string>()?.Trim(), calls);
    }

    public async Task<IReadOnlyList<float[]>?> EmbedAsync(IReadOnlyList<string> texts, CancellationToken cancellationToken)
    {
        var payload = new JsonObject
        {
            ["model"] = settings.EmbeddingModel,
            ["input"] = new JsonArray([.. texts.Select(t => (JsonNode)t[..Math.Min(t.Length, MaxEmbeddedLength)])]),
        };
        // Answered in the order asked.
        var vectors = ((await PostAsync("embeddings", payload, ReplyTimeout, cancellationToken))?["data"] as JsonArray)?
            .Select(d => d?["embedding"].Deserialize<float[]>()).OfType<float[]>().ToList();
        return vectors?.Count == texts.Count ? vectors : null;
    }

    public async Task<PictureText?> ReadPictureAsync(byte[] jpeg, CancellationToken cancellationToken)
    {
        var payload = new JsonObject
        {
            ["model"] = settings.Model,
            ["messages"] = new JsonArray(new JsonObject
            {
                ["role"] = "user",
                ["content"] = new JsonArray(
                    new JsonObject { ["type"] = "text", ["text"] = PicturePrompt },
                    new JsonObject
                    {
                        ["type"] = "image_url",
                        ["image_url"] = new JsonObject { ["url"] = $"data:image/jpeg;base64,{Convert.ToBase64String(jpeg)}", ["detail"] = "high" },
                    }),
            }),
            ["temperature"] = 0,
            ["max_tokens"] = 15000,
        };
        var choice = (await PostAsync("chat/completions", payload, PictureTimeout, cancellationToken))?["choices"]?[0];
        if (choice?["message"]?["content"]?.GetValue<string>()?.Trim() is not { Length: > 0 } text)
            return null;
        // Cut short means it never reached the end of the page: part of a page passes for all of it.
        return text == "UNREADABLE" || choice["finish_reason"]?.GetValue<string>() == "length"
            ? new PictureText(string.Empty, Readable: false)
            : new PictureText(text == "BLANK" ? string.Empty : text);
    }

    // Null for any answer but a success.
    private async Task<JsonNode?> PostAsync(string path, JsonObject payload, TimeSpan timeout, CancellationToken cancellationToken)
    {
        if (!IsConfigured)
            return null;

        using var request = new HttpRequestMessage(HttpMethod.Post, $"{settings.BaseUrl.TrimEnd('/')}/{path}")
        {
            Content = JsonContent.Create(payload),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", settings.ApiKey);
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        limit.CancelAfter(timeout);

        try
        {
            using var response = await http.SendAsync(request, limit.Token);
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("The assistant's model answered {StatusCode} on {Path}", (int)response.StatusCode, path);
                return null;
            }

            return await response.Content.ReadFromJsonAsync<JsonNode>(limit.Token);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException or InvalidOperationException)
        {
            logger.LogWarning(ex, "The assistant's model did not answer on {Path}", path);
            return null;
        }
    }

    private static JsonNode Message(ChatTurn turn)
    {
        var message = new JsonObject { ["role"] = turn.Role, ["content"] = turn.Content };
        if (turn.ToolCalls is { Count: > 0 })
            message["tool_calls"] = new JsonArray([.. turn.ToolCalls.Select(c => (JsonNode)new JsonObject
            {
                ["id"] = c.Id,
                ["type"] = "function",
                ["function"] = new JsonObject { ["name"] = c.Name, ["arguments"] = c.Arguments },
            })]);
        if (turn.ToolCallId is not null)
            message["tool_call_id"] = turn.ToolCallId;
        return message;
    }
}
