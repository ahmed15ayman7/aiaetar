using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Nodes;

using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.AssistantService;

// OpenAI Chat Completions over plain HTTP, with function calling for the live tools; no SDK.
public class OpenAiChatModel(HttpClient http, IOptions<AssistantSettings> options, ILogger<OpenAiChatModel> logger) : IChatModel
{
    private readonly AssistantSettings settings = options.Value;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(settings.ApiKey);

    public async Task<ChatReply?> CompleteAsync(IReadOnlyList<ChatTurn> messages, IReadOnlyList<ChatTool> tools, CancellationToken cancellationToken)
    {
        if (!IsConfigured)
            return null;

        var payload = new JsonObject
        {
            ["model"] = settings.Model,
            ["messages"] = new JsonArray([.. messages.Select(Message)]),
            ["temperature"] = 0.2,
            ["max_tokens"] = 600,
        };
        if (tools.Count > 0)
            payload["tools"] = new JsonArray([.. tools.Select(t => (JsonNode)new JsonObject
            {
                ["type"] = "function",
                ["function"] = new JsonObject { ["name"] = t.Name, ["description"] = t.Description, ["parameters"] = t.Parameters.DeepClone() },
            })]);

        using var request = new HttpRequestMessage(HttpMethod.Post, $"{settings.BaseUrl.TrimEnd('/')}/chat/completions")
        {
            Content = JsonContent.Create(payload),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", settings.ApiKey);

        try
        {
            using var response = await http.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("The assistant's model answered {StatusCode}", (int)response.StatusCode);
                return null;
            }

            var message = (await response.Content.ReadFromJsonAsync<JsonNode>(cancellationToken))?["choices"]?[0]?["message"];
            if (message is null)
                return null;
            var calls = (message["tool_calls"] as JsonArray ?? [])
                .Select(c => (Id: c?["id"]?.GetValue<string>(), Name: c?["function"]?["name"]?.GetValue<string>(), Arguments: c?["function"]?["arguments"]?.GetValue<string>()))
                .Where(c => c.Id is not null && c.Name is not null)
                .Select(c => new ToolCall(c.Id!, c.Name!, c.Arguments ?? "{}"))
                .ToList();
            return new ChatReply(message["content"]?.GetValue<string>()?.Trim(), calls);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or System.Text.Json.JsonException or InvalidOperationException)
        {
            logger.LogWarning(ex, "The assistant's model did not answer");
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
