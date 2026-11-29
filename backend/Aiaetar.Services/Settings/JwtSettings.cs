using System.ComponentModel.DataAnnotations;

namespace Aiaetar.Services.Settings;

public class JwtSettings
{
    public const string SectionName = "Jwt";

    [Required]
    public string Issuer { get; set; } = string.Empty;

    [Required]
    public string Audience { get; set; } = string.Empty;

    // Secret: dotnet user-secrets locally, environment variable Jwt__Key when deployed. Never in appsettings.
    [Required, MinLength(32)]
    public string Key { get; set; } = string.Empty;

    [Range(1, 1440)]
    public int AccessTokenMinutes { get; set; } = 15;
}
