namespace Aiaetar.WebAPI.Settings;

public class RateLimitingSettings
{
    public const string SectionName = "RateLimiting";

    public int GeneralPermitLimit { get; set; } = 100;
    public int GeneralWindowSeconds { get; set; } = 60;

    public int AuthPermitLimit { get; set; } = 5;
    public int AuthWindowSeconds { get; set; } = 60;

    public int VerifyPermitLimit { get; set; } = 30;
    public int VerifyWindowSeconds { get; set; } = 60;

    // The public contact form: a person writes once, so the window is the day rather than the minute.
    public int ContactPermitLimit { get; set; } = 5;
    public int ContactWindowSeconds { get; set; } = 600;

    // The site's assistant: a conversation is a handful of messages, so twenty in ten minutes is generous.
    public int AssistantPermitLimit { get; set; } = 20;
    public int AssistantWindowSeconds { get; set; } = 600;
}
