namespace Aiaetar.Services.Settings;

// The assistant's language model (OpenAI Chat Completions). With no key the assistant answers "unavailable" and the
// site keeps its contact link; the key is set per deployment (Assistant__ApiKey), never committed.
public class AssistantSettings
{
    public const string SectionName = "Assistant";

    public string? ApiKey { get; set; }
    public string Model { get; set; } = "gpt-4.1-mini";
    public string BaseUrl { get; set; } = "https://api.openai.com/v1";
}
