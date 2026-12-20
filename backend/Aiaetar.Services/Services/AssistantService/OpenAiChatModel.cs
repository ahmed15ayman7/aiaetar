using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Nodes;

using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

using Aiaetar.Services.Settings;

namespace Aiaetar.Services.Services.AssistantService;

// OpenAI Chat Completions over plain HTTP: one request, one reply, no SDK.
public class OpenAiChatModel(HttpClient http, IOptions<AssistantSettings> options, ILogger<OpenAiChatModel> logger) : IChatModel
{
    private readonly AssistantSettings settings = options.Value;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(settings.ApiKey);

    public async Task<string?> CompleteAsync(IReadOnlyList<ChatTurn> messages, CancellationToken cancellationToken)
    {
        if (!IsConfigured)
            return null;

        using var request = new HttpRequestMessage(HttpMethod.Post, $"{settings.BaseUrl.TrimEnd('/')}/chat/completions")
        {
            Content = JsonContent.Create(new
            {
                model = settings.Model,
                messages = messages.Select(m => new { role = m.Role, content = m.Content }),
                temperature = 0.2,
                max_tokens = 600,
            }),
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

            var body = await response.Content.ReadFromJsonAsync<JsonNode>(cancellationToken);
            return body?["choices"]?[0]?["message"]?["content"]?.GetValue<string>()?.Trim();
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or System.Text.Json.JsonException)
        {
            logger.LogWarning(ex, "The assistant's model did not answer");
            return null;
        }
    }
}
