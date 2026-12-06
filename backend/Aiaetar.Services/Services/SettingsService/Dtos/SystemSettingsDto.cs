namespace Aiaetar.Services.Services.SettingsService.Dtos;

// What the settings screen reads. IsStored is false while the table has no row, in which case every value is the
// environment default and the screen says so.
public class SystemSettingsDto
{
    public required string InstituteNameAr { get; set; }
    public required string InstituteNameEn { get; set; }
    public required string ContactEmail { get; set; }
    public required string VerificationBaseUrl { get; set; }
    public int SessionMinutes { get; set; }
    public Dictionary<string, string> Extra { get; set; } = new();
    public bool IsStored { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
