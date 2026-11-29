namespace Aiaetar.WebAPI.Settings;

public class CorsSettings
{
    public const string SectionName = "Cors";
    public const string PolicyName = "Frontends";

    // The public site and the admin dashboard. Explicit origins only — never AllowAnyOrigin.
    public string[] AllowedOrigins { get; set; } = [];
}
