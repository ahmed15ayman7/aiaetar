namespace Aiaetar.Services.Services.SettingsService.Dtos;

// The settings screen's save. Every field is required except Extra, which carries any future key.
public class UpdateSystemSettingsDto
{
    public string InstituteNameAr { get; set; } = string.Empty;
    public string InstituteNameEn { get; set; } = string.Empty;
    public string ContactEmail { get; set; } = string.Empty;
    public string VerificationBaseUrl { get; set; } = string.Empty;
    public int SessionMinutes { get; set; }
    public Dictionary<string, string>? Extra { get; set; }
}
